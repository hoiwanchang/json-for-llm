import { NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { LlmProxyService } from '../services/llm-proxy.service';
import { ResolvedLlmProxyOptions } from '../interfaces';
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
export declare class LlmProxyMiddleware implements NestMiddleware {
    private readonly llmProxyService;
    private readonly options;
    private readonly logger;
    private routePatterns;
    constructor(llmProxyService: LlmProxyService, options: ResolvedLlmProxyOptions);
    /**
     * Compile route patterns from model configurations
     * This is called once during construction
     */
    private compileRoutePatterns;
    /**
     * Middleware handler
     */
    use(req: Request, res: Response, next: NextFunction): Promise<void>;
}
