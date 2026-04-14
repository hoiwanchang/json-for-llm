# json-for-llm

A NestJS plugin that provides standardized JSON responses for LLM consumption, with automatic sensitive field filtering and dynamic model support.

## Features

- **Config-driven**: Add or remove models without code changes
- **Sensitive field filtering**: Automatically excludes password, credit card, tokens, etc.
- **Frontend route interception**: Transparent support via middleware
- **Standardized response format**: Consistent JSON structure for all content types
- **Nginx template included**: Easy deployment with configurable nginx.conf

## Installation

```bash
npm install json-for-llm
```

## Quick Start

```typescript
import { jsonForLlm } from 'json-for-llm';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(jsonForLlm({
    backendUrl: 'http://localhost:3000',
    globalPrefix: 'api/v1',
    models: [
      { model: 'Article', route: 'articles' },
      { model: 'Person', route: 'people' },
    ],
  }));

  await app.listen(3000);
}
bootstrap();
```

## Response Format

All responses follow the `LLMResponse` interface:

```typescript
{
  llm: {
    version: string;
    format: 'article' | 'event' | 'profile' | 'job' | 'publication' | 'page';
    generated_at: string;
    ttl_seconds: number;
  };
  title: string;
  url: string;
  summary: string;
  content: {
    type: 'markdown';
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
  links: { url: string; text: string; internal: boolean }[];
  images: { url: string; alt: string; title?: string }[];
}
```

## Sensitive Field Filtering

The following fields are automatically excluded from all responses:

- `password`, `passwd`, `pwd`
- `creditCard`, `creditCardNumber`, `cvv`, `cvc`
- `ssn`, `socialSecurityNumber`
- `secret`, `token`, `apiKey`, `privateKey`
- `casdoorId`, `authProvider`

## API

### `jsonForLlm(options)`

Main express middleware for LLM-ready responses.

### Options

```typescript
interface LlmProxyOptions {
  /** Backend service URL (e.g., 'http://localhost:3000') */
  backendUrl: string;

  /** NestJS global prefix (default: 'api/v1') */
  globalPrefix?: string;

  /** List of models to expose */
  models: ModelConfig[];

  /** Additional fields to exclude */
  excludeFields?: string[];

  /** Header name for LLM-Ready protocol (default: 'x-llm-ready') */
  headerName?: string;

  /** Enable middleware interception (default: true) */
  enableMiddleware?: boolean;
}

interface ModelConfig {
  /** Prisma model name */
  model: string;

  /** URL route segment */
  route: string;

  /** Slug field name (default: 'slug') */
  slugField?: string;

  /** Prisma include config */
  include?: Record<string, any>;

  /** Response format */
  format?: 'article' | 'event' | 'profile' | 'job' | 'publication' | 'page';
}
```

## License

MIT
