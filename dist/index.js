"use strict";
/**
 * @szicm/llm-proxy - LLM-Ready Proxy Plugin for NestJS + Prisma
 *
 * A standalone, configurable NestJS module that provides standardized
 * JSON endpoints for LLM consumption, with automatic sensitive field
 * filtering and dynamic model support.
 *
 * @example
 * ```typescript
 * // In your AppModule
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_SENSITIVE_FIELDS = exports.sanitizeForLLM = exports.filterSensitiveFields = exports.LlmProxyMiddleware = exports.LlmProxyController = exports.PRISMA_SERVICE_TOKEN = exports.LlmProxyService = exports.resolveLlmProxyOptions = exports.LlmProxyModule = void 0;
// Module
var llm_proxy_module_1 = require("./llm-proxy.module");
Object.defineProperty(exports, "LlmProxyModule", { enumerable: true, get: function () { return llm_proxy_module_1.LlmProxyModule; } });
Object.defineProperty(exports, "resolveLlmProxyOptions", { enumerable: true, get: function () { return llm_proxy_module_1.resolveLlmProxyOptions; } });
// Service
var llm_proxy_service_1 = require("./services/llm-proxy.service");
Object.defineProperty(exports, "LlmProxyService", { enumerable: true, get: function () { return llm_proxy_service_1.LlmProxyService; } });
Object.defineProperty(exports, "PRISMA_SERVICE_TOKEN", { enumerable: true, get: function () { return llm_proxy_service_1.PRISMA_SERVICE_TOKEN; } });
// Controller
var llm_proxy_controller_1 = require("./controllers/llm-proxy.controller");
Object.defineProperty(exports, "LlmProxyController", { enumerable: true, get: function () { return llm_proxy_controller_1.LlmProxyController; } });
// Middleware
var llm_proxy_middleware_1 = require("./middleware/llm-proxy.middleware");
Object.defineProperty(exports, "LlmProxyMiddleware", { enumerable: true, get: function () { return llm_proxy_middleware_1.LlmProxyMiddleware; } });
// Utilities
var field_filter_util_1 = require("./utils/field-filter.util");
Object.defineProperty(exports, "filterSensitiveFields", { enumerable: true, get: function () { return field_filter_util_1.filterSensitiveFields; } });
Object.defineProperty(exports, "sanitizeForLLM", { enumerable: true, get: function () { return field_filter_util_1.sanitizeForLLM; } });
Object.defineProperty(exports, "DEFAULT_SENSITIVE_FIELDS", { enumerable: true, get: function () { return field_filter_util_1.DEFAULT_SENSITIVE_FIELDS; } });
//# sourceMappingURL=index.js.map