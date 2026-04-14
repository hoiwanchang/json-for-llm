import {
  Controller,
  Get,
  Param,
  Headers,
  Res,
  HttpStatus,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { LlmProxyService } from '../services/llm-proxy.service';
import { ModelConfig, ResolvedLlmProxyOptions } from '../interfaces';

/**
 * LLM-Ready Proxy Controller
 *
 * Provides standardized JSON endpoints for LLM consumption.
 * Routes are validated against the configured models at runtime.
 */
@Controller()
export class LlmProxyController {
  private readonly logger = new Logger(LlmProxyController.name);

  constructor(
    private readonly llmProxyService: LlmProxyService,
    private readonly options: ResolvedLlmProxyOptions,
  ) {}

  /**
   * Health check endpoint
   */
  @Get('llm/health')
  health() {
    return { status: 'ok', service: 'llm-ready' };
  }

  /**
   * Generic model endpoint - dynamically handles any configured model
   * Path: /llm/:model/:slug
   */
  @Get('llm/:model/:slug')
  async getBySlug(
    @Param('model') model: string,
    @Param('slug') slug: string,
    @Headers('x-llm-ready') llmReady: string,
    @Res() res: Response,
  ) {
    // Require the LLM-Ready header for this endpoint
    if (llmReady !== 'true') {
      throw new NotFoundException('Not found');
    }

    const config = this.findModelConfig(model);
    if (!config) {
      throw new NotFoundException(`Model '${model}' not configured for LLM-Ready proxy`);
    }

    // Note: Prisma client will be injected via the service
    // This is handled by the module's dependency injection
    const result = await this.llmProxyService.getBySlug(
      config.model,
      slug,
      config,
      (this as any).prisma, // Will be set by module
    );

    if (!result) {
      throw new NotFoundException(`${model} '${slug}' not found`);
    }

    return this.buildResponse(result, res);
  }

  /**
   * Root-level page endpoint (for models with empty route)
   * Path: /llm/page/:slug
   */
  @Get('llm/page/:slug')
  async getPage(
    @Param('slug') slug: string,
    @Headers('x-llm-ready') llmReady: string,
    @Res() res: Response,
  ) {
    if (llmReady !== 'true') {
      throw new NotFoundException('Not found');
    }

    const config = this.findModelConfig('');
    if (!config) {
      throw new NotFoundException('Page model not configured');
    }

    const result = await this.llmProxyService.getBySlug(
      config.model,
      slug,
      config,
      (this as any).prisma,
    );

    if (!result) {
      throw new NotFoundException(`Page '${slug}' not found`);
    }

    return this.buildResponse(result, res);
  }

  /**
   * Find model configuration by route path
   */
  private findModelConfig(route: string): ModelConfig | undefined {
    return this.options.models.find(m => m.route === route);
  }

  /**
   * Build response with proper headers
   */
  private buildResponse<T>(data: T, res: Response) {
    res.set({
      'Content-Type': this.options.contentType,
      'X-LLM-Ready': 'true',
      'Cache-Control': this.options.cacheControl,
    });
    return res.status(HttpStatus.OK).json(data);
  }
}
