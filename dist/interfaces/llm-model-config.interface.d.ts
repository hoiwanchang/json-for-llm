/**
 * Configuration for a single model in the LLM-Ready proxy
 */
export interface ModelConfig {
    /**
     * Prisma model name (e.g., 'Article', 'Person', 'Event')
     */
    model: string;
    /**
     * URL route segment (e.g., 'articles', 'people', 'events')
     * If empty string '', the model is accessed at root level (e.g., /page-slug)
     */
    route: string;
    /**
     * Field to use as the unique identifier for lookups (default: 'slug')
     */
    slugField?: string;
    /**
     * Prisma include configuration for relations
     * Mutually exclusive with 'select'
     */
    include?: Record<string, any>;
    /**
     * Prisma select configuration for specific fields
     * Mutually exclusive with 'include'
     */
    select?: Record<string, any>;
    /**
     * Additional fields to exclude for this specific model
     * Combined with global excludeFields from LlmProxyOptions
     */
    excludeFields?: string[];
    /**
     * Response format type for LLM response normalization
     */
    format?: 'article' | 'event' | 'profile' | 'job' | 'publication' | 'page';
    /**
     * Custom transform function to modify data before building LLMResponse
     */
    transform?: (data: any) => any;
    /**
     * Enable/disable frontend route interception for this model (default: true)
     */
    interceptFrontendRoutes?: boolean;
}
