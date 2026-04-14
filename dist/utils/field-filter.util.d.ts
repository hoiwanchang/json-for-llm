/**
 * Default list of sensitive field names to exclude from LLM responses
 */
export declare const DEFAULT_SENSITIVE_FIELDS: string[];
/**
 * Checks if a field name is considered sensitive
 */
export declare function isSensitiveField(fieldName: string, sensitiveFields: Set<string>): boolean;
/**
 * Filters sensitive fields from an object
 *
 * @param data - The object to filter
 * @param extraExclude - Additional field names to exclude beyond defaults
 * @returns A new object with sensitive fields removed
 */
export declare function filterSensitiveFields<T extends Record<string, any>>(data: T, extraExclude?: string[]): Partial<T>;
/**
 * Creates a filtered copy of an object with sensitive fields removed,
 * including Date objects converted to ISO strings
 */
export declare function sanitizeForLLM<T extends Record<string, any>>(data: T, extraExclude?: string[]): Record<string, any>;
