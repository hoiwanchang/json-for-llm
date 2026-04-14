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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var LlmProxyController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.LlmProxyController = void 0;
const common_1 = require("@nestjs/common");
const llm_proxy_service_1 = require("../services/llm-proxy.service");
/**
 * LLM-Ready Proxy Controller
 *
 * Provides standardized JSON endpoints for LLM consumption.
 * Routes are validated against the configured models at runtime.
 */
let LlmProxyController = LlmProxyController_1 = class LlmProxyController {
    constructor(llmProxyService, options) {
        this.llmProxyService = llmProxyService;
        this.options = options;
        this.logger = new common_1.Logger(LlmProxyController_1.name);
    }
    /**
     * Health check endpoint
     */
    health() {
        return { status: 'ok', service: 'llm-ready' };
    }
    /**
     * Generic model endpoint - dynamically handles any configured model
     * Path: /llm/:model/:slug
     */
    async getBySlug(model, slug, llmReady, res) {
        // Require the LLM-Ready header for this endpoint
        if (llmReady !== 'true') {
            throw new common_1.NotFoundException('Not found');
        }
        const config = this.findModelConfig(model);
        if (!config) {
            throw new common_1.NotFoundException(`Model '${model}' not configured for LLM-Ready proxy`);
        }
        // Note: Prisma client will be injected via the service
        // This is handled by the module's dependency injection
        const result = await this.llmProxyService.getBySlug(config.model, slug, config, this.prisma);
        if (!result) {
            throw new common_1.NotFoundException(`${model} '${slug}' not found`);
        }
        return this.buildResponse(result, res);
    }
    /**
     * Root-level page endpoint (for models with empty route)
     * Path: /llm/page/:slug
     */
    async getPage(slug, llmReady, res) {
        if (llmReady !== 'true') {
            throw new common_1.NotFoundException('Not found');
        }
        const config = this.findModelConfig('');
        if (!config) {
            throw new common_1.NotFoundException('Page model not configured');
        }
        const result = await this.llmProxyService.getBySlug(config.model, slug, config, this.prisma);
        if (!result) {
            throw new common_1.NotFoundException(`Page '${slug}' not found`);
        }
        return this.buildResponse(result, res);
    }
    /**
     * Find model configuration by route path
     */
    findModelConfig(route) {
        return this.options.models.find(m => m.route === route);
    }
    /**
     * Build response with proper headers
     */
    buildResponse(data, res) {
        res.set({
            'Content-Type': this.options.contentType,
            'X-LLM-Ready': 'true',
            'Cache-Control': this.options.cacheControl,
        });
        return res.status(common_1.HttpStatus.OK).json(data);
    }
};
exports.LlmProxyController = LlmProxyController;
__decorate([
    (0, common_1.Get)('llm/health'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], LlmProxyController.prototype, "health", null);
__decorate([
    (0, common_1.Get)('llm/:model/:slug'),
    __param(0, (0, common_1.Param)('model')),
    __param(1, (0, common_1.Param)('slug')),
    __param(2, (0, common_1.Headers)('x-llm-ready')),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, Object]),
    __metadata("design:returntype", Promise)
], LlmProxyController.prototype, "getBySlug", null);
__decorate([
    (0, common_1.Get)('llm/page/:slug'),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Headers)('x-llm-ready')),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], LlmProxyController.prototype, "getPage", null);
exports.LlmProxyController = LlmProxyController = LlmProxyController_1 = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [llm_proxy_service_1.LlmProxyService, Object])
], LlmProxyController);
//# sourceMappingURL=llm-proxy.controller.js.map