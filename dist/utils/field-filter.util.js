"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_SENSITIVE_FIELDS = void 0;
exports.isSensitiveField = isSensitiveField;
exports.filterSensitiveFields = filterSensitiveFields;
exports.sanitizeForLLM = sanitizeForLLM;
/**
 * Default list of sensitive field names to exclude from LLM responses
 */
exports.DEFAULT_SENSITIVE_FIELDS = [
    // Password variants
    'password',
    'passwd',
    'pwd',
    'passwordHash',
    'passwordHash',
    'hashedPassword',
    // Payment / Credit Card
    'creditCard',
    'creditCardNumber',
    'creditCardNumber',
    'cardNumber',
    'cvv',
    'cvc',
    'cvv2',
    // Government IDs
    'ssn',
    'socialSecurityNumber',
    'nationalId',
    'passportNumber',
    'driverLicense',
    // Authentication / Security
    'secret',
    'secretKey',
    'token',
    'accessToken',
    'refreshToken',
    'apiKey',
    'apiSecret',
    'privateKey',
    'publicKey',
    'encryptionKey',
    // OAuth / External Auth
    'casdoorId',
    'authProvider',
    'authProviderId',
    'oauthId',
    'openid',
    // Session / JWT
    'sessionToken',
    'jwtToken',
    'bearerToken',
    // Internal / Debug
    'internalNotes',
    'privateNotes',
    'adminNotes',
];
/**
 * Checks if a field name is considered sensitive
 */
function isSensitiveField(fieldName, sensitiveFields) {
    const lowerName = fieldName.toLowerCase();
    for (const sensitive of sensitiveFields) {
        if (lowerName.includes(sensitive.toLowerCase())) {
            return true;
        }
    }
    return false;
}
/**
 * Filters sensitive fields from an object
 *
 * @param data - The object to filter
 * @param extraExclude - Additional field names to exclude beyond defaults
 * @returns A new object with sensitive fields removed
 */
function filterSensitiveFields(data, extraExclude = []) {
    if (!data || typeof data !== 'object') {
        return data;
    }
    const sensitiveFields = new Set([
        ...exports.DEFAULT_SENSITIVE_FIELDS,
        ...extraExclude.map(f => f.toLowerCase()),
    ]);
    const result = {};
    for (const [key, value] of Object.entries(data)) {
        if (!isSensitiveField(key, sensitiveFields)) {
            // Recursively filter nested objects (but not arrays)
            if (value && typeof value === 'object' && !Array.isArray(value)) {
                result[key] = filterSensitiveFields(value, extraExclude);
            }
            else if (Array.isArray(value)) {
                // Filter each item in arrays if they are objects
                result[key] = value.map(item => typeof item === 'object' && item !== null
                    ? filterSensitiveFields(item, extraExclude)
                    : item);
            }
            else {
                result[key] = value;
            }
        }
    }
    return result;
}
/**
 * Creates a filtered copy of an object with sensitive fields removed,
 * including Date objects converted to ISO strings
 */
function sanitizeForLLM(data, extraExclude = []) {
    const filtered = filterSensitiveFields(data, extraExclude);
    const result = {};
    for (const [key, value] of Object.entries(filtered)) {
        if (value instanceof Date) {
            result[key] = value.toISOString();
        }
        else if (value && typeof value === 'object' && !Array.isArray(value)) {
            result[key] = sanitizeForLLM(value, extraExclude);
        }
        else {
            result[key] = value;
        }
    }
    return result;
}
//# sourceMappingURL=field-filter.util.js.map