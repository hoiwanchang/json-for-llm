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
var LlmProxyModule_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.LlmProxyModule = void 0;
exports.resolveLlmProxyOptions = resolveLlmProxyOptions;
const common_1 = require("@nestjs/common");
const llm_proxy_controller_1 = require("./controllers/llm-proxy.controller");
const llm_proxy_service_1 = require("./services/llm-proxy.service");
const llm_proxy_middleware_1 = require("./middleware/llm-proxy.middleware");
/**
 * Default sensitive fields to always exclude
 */
const DEFAULT_EXCLUDE_FIELDS = [
    'password',
    'passwd',
    'pwd',
    'creditCard',
    'creditCardNumber',
    'cvv',
    'cvc',
    'ssn',
    'socialSecurityNumber',
    'secret',
    'token',
    'apiKey',
    'privateKey',
    'secretKey',
    'casdoorId',
    'authProvider',
];
/**
 * String token for resolved LLM proxy options
 */
const LLM_PROXY_RESOLVED_OPTIONS = 'LLM_PROXY_RESOLVED_OPTIONS';
/**
 * String token for LLM proxy options input
 */
const LLM_PROXY_OPTIONS = 'LLM_PROXY_OPTIONS';
/**
 * Resolve and validate options with defaults
 */
function resolveLlmProxyOptions(options) {
    if (!options.models || options.models.length === 0) {
        throw new Error('At least one model must be configured for LlmProxyModule');
    }
    if (!options.backendUrl) {
        throw new Error('backendUrl is required for LlmProxyModule');
    }
    return {
        globalPrefix: options.globalPrefix || 'api/v1',
        backendUrl: options.backendUrl,
        models: options.models,
        excludeFields: [
            ...DEFAULT_EXCLUDE_FIELDS,
            ...(options.excludeFields || []),
        ],
        headerName: options.headerName || 'x-llm-ready',
        contentType: options.contentType || 'application/llm+json',
        cacheControl: options.cacheControl || 'private, max-age=3600',
        enableMiddleware: options.enableMiddleware !== false,
        maxContentLength: options.maxContentLength || 3000,
        wordsPerMinute: options.wordsPerMinute || 500,
    };
}
/**
 * LLM-Ready Proxy Module
 *
 * A NestJS module that provides standardized JSON endpoints for LLM consumption.
 *
 * IMPORTANT: This module requires a PrismaService to be available in the DI container.
 * Ensure your application has PrismaModule imported (it is typically marked as @Global()).
 *
 * Usage in host project:
 * ```typescript
 * // app.module.ts
 * import { LlmProxyModule } from '@szicm/llm-proxy';
 *
 * @Module({
 *   imports: [
 *     LlmProxyModule.register({
 *       backendUrl: 'http://localhost:3000',
 *       globalPrefix: 'api/v1',
 *       models: [
 *         { model: 'Article', route: 'articles', include: { author: true, tags: true } },
 *         { model: 'Person', route: 'people', include: { avatar: true } },
 *       ],
 *     }),
 *   ],
 * })
 * export class AppModule {}
 * ```
 */
let LlmProxyModule = LlmProxyModule_1 = class LlmProxyModule {
    constructor(options) {
        this.options = options;
    }
    /**
     * Synchronous registration with configuration object
     */
    static register(options) {
        return {
            module: LlmProxyModule_1,
            providers: [
                { provide: LLM_PROXY_OPTIONS, useValue: options },
                { provide: llm_proxy_service_1.PRISMA_SERVICE_TOKEN, useExisting: 'PrismaService' },
            ],
            exports: [llm_proxy_service_1.LlmProxyService],
        };
    }
    /**
     * Async registration with factory function (for use with ConfigService)
     */
    static registerAsync(optionsFactory) {
        return {
            module: LlmProxyModule_1,
            providers: [
                {
                    provide: 'LLM_PROXY_OPTIONS_FACTORY',
                    useFactory: optionsFactory.useFactory,
                    inject: optionsFactory.inject || [],
                },
                {
                    provide: LLM_PROXY_OPTIONS,
                    useFactory: async (...args) => {
                        const options = await optionsFactory.useFactory(...args);
                        return resolveLlmProxyOptions(options);
                    },
                    inject: ['LLM_PROXY_OPTIONS_FACTORY'],
                },
                { provide: llm_proxy_service_1.PRISMA_SERVICE_TOKEN, useExisting: 'PrismaService' },
            ],
            exports: [llm_proxy_service_1.LlmProxyService],
        };
    }
    /**
     * Configure the middleware for this module
     */
    configure(consumer) {
        if (this.options.enableMiddleware) {
            consumer.apply(llm_proxy_middleware_1.LlmProxyMiddleware).forRoutes('*');
        }
    }
};
exports.LlmProxyModule = LlmProxyModule;
exports.LlmProxyModule = LlmProxyModule = LlmProxyModule_1 = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        controllers: [llm_proxy_controller_1.LlmProxyController],
        providers: [
            {
                provide: LLM_PROXY_RESOLVED_OPTIONS,
                useFactory: (options) => resolveLlmProxyOptions(options),
                inject: [LLM_PROXY_OPTIONS],
            },
            llm_proxy_service_1.LlmProxyService,
            {
                provide: llm_proxy_middleware_1.LlmProxyMiddleware,
                useFactory: (service, options, prisma) => {
                    if (prisma) {
                        service.setPrisma(prisma);
                    }
                    return new llm_proxy_middleware_1.LlmProxyMiddleware(service, options);
                },
                inject: [llm_proxy_service_1.LlmProxyService, LLM_PROXY_RESOLVED_OPTIONS, llm_proxy_service_1.PRISMA_SERVICE_TOKEN],
            },
        ],
        exports: [llm_proxy_service_1.LlmProxyService, LLM_PROXY_RESOLVED_OPTIONS],
    }),
    __metadata("design:paramtypes", [Object])
], LlmProxyModule);
//# sourceMappingURL=llm-proxy.module.js.map