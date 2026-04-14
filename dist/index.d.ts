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
export { LlmProxyModule, resolveLlmProxyOptions } from './llm-proxy.module';
export { LlmProxyOptions, ResolvedLlmProxyOptions, ModelConfig, } from './interfaces';
export { LlmProxyService, PRISMA_SERVICE_TOKEN } from './services/llm-proxy.service';
export { LlmProxyController } from './controllers/llm-proxy.controller';
export { LlmProxyMiddleware } from './middleware/llm-proxy.middleware';
export { filterSensitiveFields, sanitizeForLLM, DEFAULT_SENSITIVE_FIELDS, } from './utils/field-filter.util';
export { LLMResponse } from './interfaces/llm-response.interface';
