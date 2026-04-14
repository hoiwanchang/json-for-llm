import { Injectable, Logger } from '@nestjs/common';
import { ModelConfig, ResolvedLlmProxyOptions } from '../interfaces';
import { filterSensitiveFields, sanitizeForLLM } from '../utils/field-filter.util';
import { LLMResponse } from '../interfaces/llm-response.interface';

const VERSION = '1.0.0';

/**
 * Token for Prisma service injection
 * This allows the plugin to work with any Prisma-like service
 */
export const PRISMA_SERVICE_TOKEN = 'PRISMA_SERVICE';

@Injectable()
export class LlmProxyService {
  private readonly logger = new Logger(LlmProxyService.name);
  private _prisma: any = null;

  constructor(
    private readonly options: ResolvedLlmProxyOptions,
  ) {}

  /**
   * Set the Prisma service (called by the module during setup)
   */
  setPrisma(prisma: any): void {
    this._prisma = prisma;
  }

  /**
   * Get a record by slug from the specified model
   */
  async getBySlug(
    modelName: string,
    slug: string,
    config: ModelConfig,
    prisma?: any, // Optional: can be passed directly or use injected
  ): Promise<LLMResponse | null> {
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
      const queryOptions: Record<string, any> = { [slugField]: slug };

      const query: any = { where: queryOptions };
      if (config.select) {
        query.select = config.select;
      } else if (config.include) {
        query.include = config.include;
      }

      const data = await model.findUnique(query);
      if (!data) {
        return null;
      }

      // Apply custom transform if provided
      const transformed = config.transform ? config.transform(data) : data;

      // Filter sensitive fields
      const filtered = filterSensitiveFields(transformed, [
        ...(this.options.excludeFields || []),
        ...(config.excludeFields || []),
      ]);

      // Sanitize for LLM (convert Dates, etc.)
      const sanitized = sanitizeForLLM(filtered, this.options.excludeFields || []);

      // Build LLM response
      return this.buildLLMResponse(sanitized, config);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Error fetching ${modelName}/${slug}: ${message}`);
      return null;
    }
  }

  /**
   * Build a standardized LLM response from raw data
   */
  private buildLLMResponse(data: any, config: ModelConfig): LLMResponse {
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

  private extractContent(data: any): { text: string } {
    // Try common content fields
    const contentFields = ['content', 'bio', 'description', 'text', 'abstract', 'abstractZh', 'abstractEn'];
    for (const field of contentFields) {
      if (data[field] && typeof data[field] === 'string') {
        return { text: data[field] };
      }
    }
    return { text: '' };
  }

  private extractTitle(data: any): string {
    if (data.title) return this.localize(data.title);
    if (data.name) return this.localize(data.name);
    if (data.slug) return data.slug;
    return '';
  }

  private extractSummary(data: any): string {
    const summaryFields = ['summary', 'excerpt', 'description', 'subtitle'];
    for (const field of summaryFields) {
      if (data[field] && typeof data[field] === 'string') {
        return data[field].slice(0, 500);
      }
    }
    return '';
  }

  private extractAuthor(data: any): string {
    if (data.author) {
      if (typeof data.author === 'string') return data.author;
      if (data.author.name) return this.localize(data.author.name);
    }
    if (data.authors && Array.isArray(data.authors)) {
      return data.authors.join(', ');
    }
    return '';
  }

  private extractPublishedAt(data: any): string {
    if (data.publishDate) return new Date(data.publishDate).toISOString();
    if (data.publishedAt) return new Date(data.publishedAt).toISOString();
    if (data.startDate) return new Date(data.startDate).toISOString();
    if (data.createdAt) return new Date(data.createdAt).toISOString();
    return '';
  }

  private extractTags(data: any): string[] {
    if (data.tags && Array.isArray(data.tags)) {
      return data.tags
        .map((t: any) => (typeof t === 'string' ? t : t?.name || ''))
        .filter(Boolean)
        .slice(0, 20);
    }
    if (data.keywords && Array.isArray(data.keywords)) {
      return [...(data.keywords || []), ...(data.keywordsZh || [])].filter(Boolean).slice(0, 20);
    }
    if (data.type) return [data.type];
    return [];
  }

  private extractLinks(data: any): { url: string; text: string; internal: boolean }[] {
    const links: { url: string; text: string; internal: boolean }[] = [];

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

  private extractImages(data: any): { url: string; alt: string; title?: string }[] {
    const images: { url: string; alt: string; title?: string }[] = [];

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

  private extractEntities(data: any, format: string): any[] {
    const entities: any[] = [];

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

  private detectLanguage(data: any): string {
    // Check language field
    if (data.language) return data.language;

    // Check extraData for language
    if (data.extraData?.language) return data.extraData.language;

    // Heuristic: check for Chinese characters in title or content
    const textToCheck = (data.title || '') + (data.content || data.bio || '');
    const chineseChars = (textToCheck.match(/[\u4e00-\u9fff]/g) || []).length;
    if (chineseChars > textToCheck.length * 0.1) {
      return 'zh';
    }

    return 'en';
  }

  private countWords(text: string): number {
    if (!text) return 0;
    // Count Chinese characters
    const chineseChars = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    // Count Latin words
    const latinWords = text
      .replace(/[\u4e00-\u9fff]/g, '')
      .split(/\s+/)
      .filter(Boolean).length;
    return chineseChars + latinWords;
  }

  private localize(value: any): string {
    if (typeof value === 'string') return value;
    if (value === null || value === undefined) return '';
    if (value.zh) return value.zh;
    if (value.en) return value.en;
    return String(value);
  }

  private buildUrl(route: string, slug: string): string {
    if (!route) {
      return `/${slug}`;
    }
    return `/${route}/${slug}`;
  }
}
