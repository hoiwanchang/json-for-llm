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

// Module
export { LlmProxyModule, resolveLlmProxyOptions } from './llm-proxy.module';

// Interfaces
export {
  LlmProxyOptions,
  ResolvedLlmProxyOptions,
  ModelConfig,
} from './interfaces';

// Service
export { LlmProxyService, PRISMA_SERVICE_TOKEN } from './services/llm-proxy.service';

// Controller
export { LlmProxyController } from './controllers/llm-proxy.controller';

// Middleware
export { LlmProxyMiddleware } from './middleware/llm-proxy.middleware';

// Utilities
export {
  filterSensitiveFields,
  sanitizeForLLM,
  DEFAULT_SENSITIVE_FIELDS,
} from './utils/field-filter.util';

// Types
export { LLMResponse } from './interfaces/llm-response.interface';
