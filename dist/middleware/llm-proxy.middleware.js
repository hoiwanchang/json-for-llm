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
var LlmProxyMiddleware_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.LlmProxyMiddleware = void 0;
const common_1 = require("@nestjs/common");
const llm_proxy_service_1 = require("../services/llm-proxy.service");
/**
 * LLM-Ready Proxy Middleware
 *
 * Intercepts incoming requests with the X-LLM-Ready header and
 * redirects them to the appropriate LLM-Ready handler based on
 * the configured frontend routes.
 *
 * This middleware provides transparent support for frontend content
 * routes (e.g., /articles/my-slug) without requiring the client
 * to know the LLM-Ready API path.
 */
let LlmProxyMiddleware = LlmProxyMiddleware_1 = class LlmProxyMiddleware {
    constructor(llmProxyService, options) {
        this.llmProxyService = llmProxyService;
        this.options = options;
        this.logger = new common_1.Logger(LlmProxyMiddleware_1.name);
        // Compiled route patterns for efficient matching
        this.routePatterns = [];
        this.compileRoutePatterns();
    }
    /**
     * Compile route patterns from model configurations
     * This is called once during construction
     */
    compileRoutePatterns() {
        for (const config of this.options.models) {
            if (!config.interceptFrontendRoutes && config.interceptFrontendRoutes !== undefined) {
                continue; // Skip if explicitly disabled
            }
            if (config.route) {
                // Pattern: /articles/:slug
                const pattern = new RegExp(`^/${config.route}/([^/]+)/?$`);
                this.routePatterns.push({ pattern, config });
            }
            else {
                // Empty route means root-level pages: /:slug
                const pattern = new RegExp(`^/([^/]+)/?$`);
                this.routePatterns.push({ pattern, config });
            }
        }
        this.logger.log(`Compiled ${this.routePatterns.length} frontend route patterns for LLM interception`);
    }
    /**
     * Middleware handler
     */
    async use(req, res, next) {
        // Check for LLM-Ready header
        const headerValue = req.headers[this.options.headerName.toLowerCase()];
        if (headerValue !== 'true') {
            return next();
        }
        // Use originalUrl to avoid NestJS setGlobalPrefix modifying the path
        // Split off query string
        const path = (req.originalUrl || req.url).split('?')[0];
        // Skip certain paths
        if (path.startsWith('/api/') ||
            path.startsWith('/llm/') ||
            path === '/health' ||
            path === '/' ||
            path === '') {
            return next();
        }
        // Try to match against configured routes
        for (const { pattern, config } of this.routePatterns) {
            const match = path.match(pattern);
            if (match) {
                const slug = match[1];
                try {
                    // Get Prisma from request (injected by controller) or use the one from service
                    // The service will get prisma from the controller
                    const prisma = req.prisma;
                    const result = await this.llmProxyService.getBySlug(config.model, slug, config, prisma);
                    if (result) {
                        // Send JSON response directly
                        res.set({
                            'Content-Type': this.options.contentType,
                            'X-LLM-Ready': 'true',
                            'Cache-Control': this.options.cacheControl,
                        });
                        res.status(common_1.HttpStatus.OK).json(result);
                        return;
                    }
                }
                catch (error) {
                    const message = error instanceof Error ? error.message : String(error);
                    this.logger.error(`Error in LLM middleware for ${path}: ${message}`);
                }
                // If we get here, the model wasn't found or there was an error
                // Fall through to 404
                res.status(common_1.HttpStatus.NOT_FOUND).json({
                    success: false,
                    error: { code: 'NOT_FOUND', message: `Cannot ${req.method} ${path}` },
                });
                return;
            }
        }
        // No matching route found, continue to next middleware/handler
        next();
    }
};
exports.LlmProxyMiddleware = LlmProxyMiddleware;
exports.LlmProxyMiddleware = LlmProxyMiddleware = LlmProxyMiddleware_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [llm_proxy_service_1.LlmProxyService, Object])
], LlmProxyMiddleware);
//# sourceMappingURL=llm-proxy.middleware.js.map