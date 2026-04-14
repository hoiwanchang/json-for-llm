/**
 * Default list of sensitive field names to exclude from LLM responses
 */
export const DEFAULT_SENSITIVE_FIELDS: string[] = [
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
export function isSensitiveField(fieldName: string, sensitiveFields: Set<string>): boolean {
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
export function filterSensitiveFields<T extends Record<string, any>>(
  data: T,
  extraExclude: string[] = []
): Partial<T> {
  if (!data || typeof data !== 'object') {
    return data;
  }

  const sensitiveFields = new Set([
    ...DEFAULT_SENSITIVE_FIELDS,
    ...extraExclude.map(f => f.toLowerCase()),
  ]);

  const result: Partial<T> = {};

  for (const [key, value] of Object.entries(data)) {
    if (!isSensitiveField(key, sensitiveFields)) {
      // Recursively filter nested objects (but not arrays)
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        result[key as keyof T] = filterSensitiveFields(value, extraExclude) as T[keyof T];
      } else if (Array.isArray(value)) {
        // Filter each item in arrays if they are objects
        result[key as keyof T] = value.map(item =>
          typeof item === 'object' && item !== null
            ? filterSensitiveFields(item, extraExclude)
            : item
        ) as T[keyof T];
      } else {
        result[key as keyof T] = value;
      }
    }
  }

  return result;
}

/**
 * Creates a filtered copy of an object with sensitive fields removed,
 * including Date objects converted to ISO strings
 */
export function sanitizeForLLM<T extends Record<string, any>>(
  data: T,
  extraExclude: string[] = []
): Record<string, any> {
  const filtered = filterSensitiveFields(data, extraExclude);

  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(filtered)) {
    if (value instanceof Date) {
      result[key] = value.toISOString();
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      result[key] = sanitizeForLLM(value as Record<string, any>, extraExclude);
    } else {
      result[key] = value;
    }
  }

  return result;
}
