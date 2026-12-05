import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import type { RequestWithContext } from '../interfaces/request-with-context.interface.js';

export interface PaginatedPayload<T> {
  items: T[];
  meta: Record<string, unknown>;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
  requestId: string | null;
  timestamp: string;
}

function isPaginatedPayload(
  value: unknown,
): value is PaginatedPayload<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'items' in value &&
    Array.isArray((value as PaginatedPayload<unknown>).items) &&
    'meta' in value &&
    typeof (value as PaginatedPayload<unknown>).meta === 'object' &&
    (value as PaginatedPayload<unknown>).meta !== null
  );
}

/**
 * Wraps successful HTTP responses in a consistent JSON envelope with optional pagination metadata.
 */
@Injectable()
export class TransformResponseInterceptor<T>
  implements NestInterceptor<T, ApiSuccessEnvelope<T | unknown[]>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiSuccessEnvelope<T | unknown[]>> {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const requestId = request.requestId ?? null;

    return next.handle().pipe(
      map((payload) => {
        const base = {
          success: true as const,
          requestId,
          timestamp: new Date().toISOString(),
        };

        if (isPaginatedPayload(payload)) {
          return {
            ...base,
            data: payload.items,
            meta: payload.meta,
          };
        }

        return {
          ...base,
          data: payload,
        };
      }),
    );
  }
}
