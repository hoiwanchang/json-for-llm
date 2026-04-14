import { ModelConfig, ResolvedLlmProxyOptions } from '../interfaces';
import { LLMResponse } from '../interfaces/llm-response.interface';
/**
 * Token for Prisma service injection
 * This allows the plugin to work with any Prisma-like service
 */
export declare const PRISMA_SERVICE_TOKEN = "PRISMA_SERVICE";
export declare class LlmProxyService {
    private readonly options;
    private readonly logger;
    private _prisma;
    constructor(options: ResolvedLlmProxyOptions);
    /**
     * Set the Prisma service (called by the module during setup)
     */
    setPrisma(prisma: any): void;
    /**
     * Get a record by slug from the specified model
     */
    getBySlug(modelName: string, slug: string, config: ModelConfig, prisma?: any): Promise<LLMResponse | null>;
    /**
     * Build a standardized LLM response from raw data
     */
    private buildLLMResponse;
    private extractContent;
    private extractTitle;
    private extractSummary;
    private extractAuthor;
    private extractPublishedAt;
    private extractTags;
    private extractLinks;
    private extractImages;
    private extractEntities;
    private detectLanguage;
    private countWords;
    private localize;
    private buildUrl;
}
