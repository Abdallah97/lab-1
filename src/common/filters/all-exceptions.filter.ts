import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Inject,
  Logger,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import type { RequestWithContext } from '../interfaces/request-with-context.interface.js';

interface ErrorEnvelope {
  success: false;
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  requestId: string | null;
  timestamp: string;
}

/**
 * Global catch-all exception filter returning a uniform error envelope and hiding internal 500 details in production.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(
    @Optional()
    @Inject(ConfigService)
    private readonly configService?: ConfigService,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithContext>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const { error, message } = this.extractErrorDetails(exception, status);

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `[${request.requestId ?? 'no-request-id'}] ${request.method} ${request.originalUrl} failed with ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ErrorEnvelope = {
      success: false,
      statusCode: status,
      error,
      message,
      path: request.originalUrl ?? request.url,
      requestId: request.requestId ?? null,
      timestamp: new Date().toISOString(),
    };

    response.status(status).json(body);
  }

  private extractErrorDetails(
    exception: unknown,
    status: number,
  ): { error: string; message: string | string[] } {
    if (exception instanceof HttpException) {
      const res = exception.getResponse();
      if (typeof res === 'string') {
        return { error: exception.name, message: res };
      }
      if (typeof res === 'object' && res !== null) {
        const record = res as Record<string, unknown>;
        const rawMessage = record.message;
        const message =
          typeof rawMessage === 'string' || Array.isArray(rawMessage)
            ? (rawMessage as string | string[])
            : exception.message;
        const error =
          typeof record.error === 'string' ? record.error : exception.name;
        return { error, message };
      }
    }

    const nodeEnv =
      this.configService?.get<string>('nodeEnv') ?? process.env.NODE_ENV;
    const exposeDetails = nodeEnv !== 'production' && exception instanceof Error;

    return {
      error: HttpStatus[status] ?? 'Internal Server Error',
      message: exposeDetails
        ? exception.message
        : 'An unexpected internal error occurred',
    };
  }
}
