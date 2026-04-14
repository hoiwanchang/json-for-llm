import { Module, MiddlewareConsumer, NestModule, Global } from '@nestjs/common';
import { LlmProxyController } from './controllers/llm-proxy.controller';
import { LlmProxyService, PRISMA_SERVICE_TOKEN } from './services/llm-proxy.service';
import { LlmProxyMiddleware } from './middleware/llm-proxy.middleware';
import {
  LlmProxyOptions,
  ResolvedLlmProxyOptions,
} from './interfaces';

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
export function resolveLlmProxyOptions(options: LlmProxyOptions): ResolvedLlmProxyOptions {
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
@Global()
@Module({
  controllers: [LlmProxyController],
  providers: [
    {
      provide: LLM_PROXY_RESOLVED_OPTIONS,
      useFactory: (options: LlmProxyOptions) => resolveLlmProxyOptions(options),
      inject: [LLM_PROXY_OPTIONS],
    },
    LlmProxyService,
    {
      provide: LlmProxyMiddleware,
      useFactory: (
        service: LlmProxyService,
        options: ResolvedLlmProxyOptions,
        prisma: any,
      ) => {
        if (prisma) {
          service.setPrisma(prisma);
        }
        return new LlmProxyMiddleware(service, options);
      },
      inject: [LlmProxyService, LLM_PROXY_RESOLVED_OPTIONS, PRISMA_SERVICE_TOKEN],
    },
  ],
  exports: [LlmProxyService, LLM_PROXY_RESOLVED_OPTIONS],
})
export class LlmProxyModule implements NestModule {
  constructor(private readonly options: ResolvedLlmProxyOptions) {}

  /**
   * Synchronous registration with configuration object
   */
  static register(options: LlmProxyOptions): any {
    return {
      module: LlmProxyModule,
      providers: [
        { provide: LLM_PROXY_OPTIONS, useValue: options },
        { provide: PRISMA_SERVICE_TOKEN, useExisting: 'PrismaService' },
      ],
      exports: [LlmProxyService],
    };
  }

  /**
   * Async registration with factory function (for use with ConfigService)
   */
  static registerAsync(optionsFactory: {
    useFactory: (...args: any[]) => LlmProxyOptions | Promise<LlmProxyOptions>;
    inject?: any[];
  }): any {
    return {
      module: LlmProxyModule,
      providers: [
        {
          provide: 'LLM_PROXY_OPTIONS_FACTORY',
          useFactory: optionsFactory.useFactory,
          inject: optionsFactory.inject || [],
        },
        {
          provide: LLM_PROXY_OPTIONS,
          useFactory: async (...args: any[]) => {
            const options = await optionsFactory.useFactory(...args);
            return resolveLlmProxyOptions(options);
          },
          inject: ['LLM_PROXY_OPTIONS_FACTORY'],
        },
        { provide: PRISMA_SERVICE_TOKEN, useExisting: 'PrismaService' },
      ],
      exports: [LlmProxyService],
    };
  }

  /**
   * Configure the middleware for this module
   */
  configure(consumer: MiddlewareConsumer): void {
    if (this.options.enableMiddleware) {
      consumer.apply(LlmProxyMiddleware).forRoutes('*');
    }
  }
}
