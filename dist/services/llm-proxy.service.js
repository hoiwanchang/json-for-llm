"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var LlmProxyService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.LlmProxyService = exports.PRISMA_SERVICE_TOKEN = void 0;
const common_1 = require("@nestjs/common");
const field_filter_util_1 = require("../utils/field-filter.util");
const VERSION = '1.0.0';
/**
 * Token for Prisma service injection
 * This allows the plugin to work with any Prisma-like service
 */
exports.PRISMA_SERVICE_TOKEN = 'PRISMA_SERVICE';
let LlmProxyService = LlmProxyService_1 = class LlmProxyService {
    constructor(options) {
        this.options = options;
        this.logger = new common_1.Logger(LlmProxyService_1.name);
        this._prisma = null;
    }
    /**
     * Set the Prisma service (called by the module during setup)
     */
    setPrisma(prisma) {
        this._prisma = prisma;
    }
    /**
     * Get a record by slug from the specified model
     */
    async getBySlug(modelName, slug, config, prisma) {
        // Use passed prisma or fall back to injected
        const db = prisma || this._prisma;
        try {
            if (!db) {
                this.logger.error('Prisma service not available. Please ensure PrismaModule is imported in your application.');
                return null;
            }
            const model = db[modelName.toLowerCase()];
            if (!model || typeof model.findUnique !== 'function') {
                this.logger.warn(`Model '${modelName}' not found or doesn't support findUnique`);
                return null;
            }
            const slugField = config.slugField || 'slug';
            const queryOptions = { [slugField]: slug };
            const query = { where: queryOptions };
            if (config.select) {
                query.select = config.select;
            }
            else if (config.include) {
                query.include = config.include;
            }
            const data = await model.findUnique(query);
            if (!data) {
                return null;
            }
            // Apply custom transform if provided
            const transformed = config.transform ? config.transform(data) : data;
            // Filter sensitive fields
            const filtered = (0, field_filter_util_1.filterSensitiveFields)(transformed, [
                ...(this.options.excludeFields || []),
                ...(config.excludeFields || []),
            ]);
            // Sanitize for LLM (convert Dates, etc.)
            const sanitized = (0, field_filter_util_1.sanitizeForLLM)(filtered, this.options.excludeFields || []);
            // Build LLM response
            return this.buildLLMResponse(sanitized, config);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            this.logger.error(`Error fetching ${modelName}/${slug}: ${message}`);
            return null;
        }
    }
    /**
     * Build a standardized LLM response from raw data
     */
    buildLLMResponse(data, config) {
        const format = config.format || 'page';
        const content = this.extractContent(data);
        const words = this.countWords(content.text);
        const title = this.extractTitle(data);
        const url = this.buildUrl(config.route, data.slug || data.id);
        return {
            llm: {
                version: VERSION,
                format,
                generated_at: new Date().toISOString(),
                ttl_seconds: 3600,
            },
            title,
            url,
            summary: this.extractSummary(data),
            content: {
                type: 'markdown',
                text: content.text.length > (this.options.maxContentLength || 3000)
                    ? content.text.slice(0, this.options.maxContentLength || 3000) + '\n\n...(truncated)'
                    : content.text,
                footnotes: [],
            },
            entities: this.extractEntities(data, format),
            metadata: {
                author: this.extractAuthor(data),
                published_at: this.extractPublishedAt(data),
                modified_at: data.updatedAt || data.createdAt || '',
                tags: this.extractTags(data),
                word_count: words,
                reading_time_seconds: Math.ceil(words / (this.options.wordsPerMinute || 500)) * 60,
                language: this.detectLanguage(data),
            },
            links: this.extractLinks(data),
            images: this.extractImages(data),
        };
    }
    extractContent(data) {
        // Try common content fields
        const contentFields = ['content', 'bio', 'description', 'text', 'abstract', 'abstractZh', 'abstractEn'];
        for (const field of contentFields) {
            if (data[field] && typeof data[field] === 'string') {
                return { text: data[field] };
            }
        }
        return { text: '' };
    }
    extractTitle(data) {
        if (data.title)
            return this.localize(data.title);
        if (data.name)
            return this.localize(data.name);
        if (data.slug)
            return data.slug;
        return '';
    }
    extractSummary(data) {
        const summaryFields = ['summary', 'excerpt', 'description', 'subtitle'];
        for (const field of summaryFields) {
            if (data[field] && typeof data[field] === 'string') {
                return data[field].slice(0, 500);
            }
        }
        return '';
    }
    extractAuthor(data) {
        if (data.author) {
            if (typeof data.author === 'string')
                return data.author;
            if (data.author.name)
                return this.localize(data.author.name);
        }
        if (data.authors && Array.isArray(data.authors)) {
            return data.authors.join(', ');
        }
        return '';
    }
    extractPublishedAt(data) {
        if (data.publishDate)
            return new Date(data.publishDate).toISOString();
        if (data.publishedAt)
            return new Date(data.publishedAt).toISOString();
        if (data.startDate)
            return new Date(data.startDate).toISOString();
        if (data.createdAt)
            return new Date(data.createdAt).toISOString();
        return '';
    }
    extractTags(data) {
        if (data.tags && Array.isArray(data.tags)) {
            return data.tags
                .map((t) => (typeof t === 'string' ? t : t?.name || ''))
                .filter(Boolean)
                .slice(0, 20);
        }
        if (data.keywords && Array.isArray(data.keywords)) {
            return [...(data.keywords || []), ...(data.keywordsZh || [])].filter(Boolean).slice(0, 20);
        }
        if (data.type)
            return [data.type];
        return [];
    }
    extractLinks(data) {
        const links = [];
        // Handle url field
        if (data.url && typeof data.url === 'string') {
            links.push({ url: data.url, text: 'Link', internal: false });
        }
        // Handle registrationUrl for events
        if (data.registrationUrl) {
            links.push({ url: data.registrationUrl, text: 'Register', internal: false });
        }
        // Handle DOI for publications
        if (data.doi) {
            links.push({ url: `https://doi.org/${data.doi}`, text: 'DOI', internal: false });
        }
        // Handle website for people
        if (data.website) {
            links.push({ url: data.website, text: 'Website', internal: false });
        }
        // Handle Google Scholar
        if (data.googleScholar) {
            links.push({ url: data.googleScholar, text: 'Google Scholar', internal: false });
        }
        // Handle ORCID
        if (data.orcid) {
            links.push({ url: `https://orcid.org/${data.orcid}`, text: 'ORCID', internal: false });
        }
        return links.slice(0, 30);
    }
    extractImages(data) {
        const images = [];
        // Handle coverImage relation
        if (data.coverImage) {
            const img = data.coverImage;
            images.push({
                url: img.url || img.src || '',
                alt: img.alt || '',
                title: img.title || '',
            });
        }
        // Handle avatar relation for people
        if (data.avatar) {
            const img = data.avatar;
            images.push({
                url: img.url || img.src || '',
                alt: this.extractTitle(data),
            });
        }
        return images.slice(0, 20);
    }
    extractEntities(data, format) {
        const entities = [];
        // Handle speakers for events
        if (format === 'event' && data.speakers && Array.isArray(data.speakers)) {
            for (const speaker of data.speakers) {
                if (speaker.person) {
                    entities.push({
                        type: 'person',
                        name: this.localize(speaker.person.name),
                        role: speaker.role || 'Speaker',
                    });
                }
            }
        }
        // Handle authors for publications
        if (format === 'publication' && data.authors && Array.isArray(data.authors)) {
            for (const author of data.authors) {
                entities.push({
                    type: 'person',
                    name: typeof author === 'string' ? author : this.localize(author),
                });
            }
        }
        return entities;
    }
    detectLanguage(data) {
        // Check language field
        if (data.language)
            return data.language;
        // Check extraData for language
        if (data.extraData?.language)
            return data.extraData.language;
        // Heuristic: check for Chinese characters in title or content
        const textToCheck = (data.title || '') + (data.content || data.bio || '');
        const chineseChars = (textToCheck.match(/[\u4e00-\u9fff]/g) || []).length;
        if (chineseChars > textToCheck.length * 0.1) {
            return 'zh';
        }
        return 'en';
    }
    countWords(text) {
        if (!text)
            return 0;
        // Count Chinese characters
        const chineseChars = (text.match(/[\u4e00-\u9fff]/g) || []).length;
        // Count Latin words
        const latinWords = text
            .replace(/[\u4e00-\u9fff]/g, '')
            .split(/\s+/)
            .filter(Boolean).length;
        return chineseChars + latinWords;
    }
    localize(value) {
        if (typeof value === 'string')
            return value;
        if (value === null || value === undefined)
            return '';
        if (value.zh)
            return value.zh;
        if (value.en)
            return value.en;
        return String(value);
    }
    buildUrl(route, slug) {
        if (!route) {
            return `/${slug}`;
        }
        return `/${route}/${slug}`;
    }
};
exports.LlmProxyService = LlmProxyService;
exports.LlmProxyService = LlmProxyService = LlmProxyService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [Object])
], LlmProxyService);
//# sourceMappingURL=llm-proxy.service.js.map