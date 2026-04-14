import { Response } from 'express';
import { LlmProxyService } from '../services/llm-proxy.service';
import { ResolvedLlmProxyOptions } from '../interfaces';
/**
 * LLM-Ready Proxy Controller
 *
 * Provides standardized JSON endpoints for LLM consumption.
 * Routes are validated against the configured models at runtime.
 */
export declare class LlmProxyController {
    private readonly llmProxyService;
    private readonly options;
    private readonly logger;
    constructor(llmProxyService: LlmProxyService, options: ResolvedLlmProxyOptions);
    /**
     * Health check endpoint
     */
    health(): {
        status: string;
        service: string;
    };
    /**
     * Generic model endpoint - dynamically handles any configured model
     * Path: /llm/:model/:slug
     */
    getBySlug(model: string, slug: string, llmReady: string, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Root-level page endpoint (for models with empty route)
     * Path: /llm/page/:slug
     */
    getPage(slug: string, llmReady: string, res: Response): Promise<Response<any, Record<string, any>>>;
    /**
     * Find model configuration by route path
     */
    private findModelConfig;
    /**
     * Build response with proper headers
     */
    private buildResponse;
}
