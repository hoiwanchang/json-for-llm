import { ModelConfig } from './llm-model-config.interface';
/**
 * Main configuration options for the LLM-Ready proxy module
 */
export interface LlmProxyOptions {
    /**
     * NestJS global prefix (e.g., 'api/v1')
     * This is used by nginx to rewrite the path correctly
     */
    globalPrefix?: string;
    /**
     * Backend service URL (e.g., 'http://szicm-api:3000')
     */
    backendUrl: string;
    /**
     * List of models to expose via LLM-Ready proxy
     */
    models: ModelConfig[];
    /**
     * Additional fields to exclude beyond the default sensitive field list
     * Default excluded: password, creditCard, creditCardNumber, cvv, cvc,
     * ssn, socialSecurityNumber, secret, token, apiKey, privateKey, secretKey,
     * casdoorId, authProvider
     */
    excludeFields?: string[];
    /**
     * HTTP header name to use for LLM-Ready protocol (default: 'x-llm-ready')
     */
    headerName?: string;
    /**
     * Content-Type for LLM responses (default: 'application/llm+json')
     */
    contentType?: string;
    /**
     * Cache-Control header value (default: 'private, max-age=3600')
     */
    cacheControl?: string;
    /**
     * Whether to enable the middleware for frontend route interception (default: true)
     */
    enableMiddleware?: boolean;
    /**
     * Maximum content length for truncation (default: 3000 characters)
     */
    maxContentLength?: number;
    /**
     * Words per minute for reading time calculation (default: 500)
     */
    wordsPerMinute?: number;
}
/**
 * Internal configuration with defaults applied
 */
export interface ResolvedLlmProxyOptions extends LlmProxyOptions {
    globalPrefix: string;
    headerName: string;
    contentType: string;
    cacheControl: string;
    enableMiddleware: boolean;
    maxContentLength: number;
    wordsPerMinute: number;
}
