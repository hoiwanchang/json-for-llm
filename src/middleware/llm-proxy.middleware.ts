import { Injectable, NestMiddleware, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { LlmProxyService } from '../services/llm-proxy.service';
import { ResolvedLlmProxyOptions, ModelConfig } from '../interfaces';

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
@Injectable()
export class LlmProxyMiddleware implements NestMiddleware {
  private readonly logger = new Logger(LlmProxyMiddleware.name);

  // Compiled route patterns for efficient matching
  private routePatterns: Array<{
    pattern: RegExp;
    config: ModelConfig;
  }> = [];

  constructor(
    private readonly llmProxyService: LlmProxyService,
    private readonly options: ResolvedLlmProxyOptions,
  ) {
    this.compileRoutePatterns();
  }

  /**
   * Compile route patterns from model configurations
   * This is called once during construction
   */
  private compileRoutePatterns(): void {
    for (const config of this.options.models) {
      if (!config.interceptFrontendRoutes && config.interceptFrontendRoutes !== undefined) {
        continue; // Skip if explicitly disabled
      }

      if (config.route) {
        // Pattern: /articles/:slug
        const pattern = new RegExp(`^/${config.route}/([^/]+)/?$`);
        this.routePatterns.push({ pattern, config });
      } else {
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
  async use(req: Request, res: Response, next: NextFunction): Promise<void> {
    // Check for LLM-Ready header
    const headerValue = req.headers[this.options.headerName.toLowerCase()];
    if (headerValue !== 'true') {
      return next();
    }

    // Use originalUrl to avoid NestJS setGlobalPrefix modifying the path
    // Split off query string
    const path = (req.originalUrl || req.url).split('?')[0];

    // Skip certain paths
    if (
      path.startsWith('/api/') ||
      path.startsWith('/llm/') ||
      path === '/health' ||
      path === '/' ||
      path === ''
    ) {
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
          const prisma = (req as any).prisma;
          const result = await this.llmProxyService.getBySlug(
            config.model,
            slug,
            config,
            prisma,
          );

          if (result) {
            // Send JSON response directly
            res.set({
              'Content-Type': this.options.contentType,
              'X-LLM-Ready': 'true',
              'Cache-Control': this.options.cacheControl,
            });
            res.status(HttpStatus.OK).json(result);
            return;
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          this.logger.error(`Error in LLM middleware for ${path}: ${message}`);
        }

        // If we get here, the model wasn't found or there was an error
        // Fall through to 404
        res.status(HttpStatus.NOT_FOUND).json({
          success: false,
          error: { code: 'NOT_FOUND', message: `Cannot ${req.method} ${path}` },
        });
        return;
      }
    }

    // No matching route found, continue to next middleware/handler
    next();
  }
}
