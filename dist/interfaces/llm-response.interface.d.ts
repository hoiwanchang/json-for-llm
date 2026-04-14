/**
 * Standard LLM-Ready response format
 */
export interface LLMResponse {
    llm: {
        version: string;
        format: string;
        generated_at: string;
        ttl_seconds: number;
    };
    title: string;
    url: string;
    summary: string;
    content: {
        type: string;
        text: string;
        footnotes: string[];
    };
    entities: any[];
    metadata: {
        author?: string;
        published_at?: string;
        modified_at?: string;
        tags: string[];
        word_count: number;
        reading_time_seconds: number;
        language: string;
    };
    links: {
        url: string;
        text: string;
        internal: boolean;
    }[];
    images: {
        url: string;
        alt: string;
        title?: string;
    }[];
}
