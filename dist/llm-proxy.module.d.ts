import { MiddlewareConsumer, NestModule } from '@nestjs/common';
import { LlmProxyOptions, ResolvedLlmProxyOptions } from './interfaces';
/**
 * Resolve and validate options with defaults
 */
export declare function resolveLlmProxyOptions(options: LlmProxyOptions): ResolvedLlmProxyOptions;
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
export declare class LlmProxyModule implements NestModule {
    private readonly options;
    constructor(options: ResolvedLlmProxyOptions);
    /**
     * Synchronous registration with configuration object
     */
    static register(options: LlmProxyOptions): any;
    /**
     * Async registration with factory function (for use with ConfigService)
     */
    static registerAsync(optionsFactory: {
        useFactory: (...args: any[]) => LlmProxyOptions | Promise<LlmProxyOptions>;
        inject?: any[];
    }): any;
    /**
     * Configure the middleware for this module
     */
    configure(consumer: MiddlewareConsumer): void;
}
