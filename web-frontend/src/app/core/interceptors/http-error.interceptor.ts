import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ProblemDetailError } from '../models/gateway.model';
import { ToastService } from '../services/toast.service';
import { SKIP_GLOBAL_ERROR_TOAST } from './http-context.tokens';

export function extractApiErrorMessage(err: HttpErrorResponse): { title: string; detail: string } {
  if (err.status === 0) {
    return {
      title: 'API Gateway Unreachable',
      detail: 'Cannot reach the TicketFlow API Gateway (port 8080). Verify services are running.',
    };
  }

  const body = (typeof err.error === 'object' && err.error !== null ? err.error : {}) as ProblemDetailError;
  const detail = body.detail || body.error || err.message || 'An unexpected error occurred.';

  switch (err.status) {
    case 400:
      return { title: body.title || 'Validation Error', detail };
    case 404:
      return { title: body.title || 'Resource Not Found', detail };
    case 409:
      return { title: body.title || 'Business Rule Conflict', detail };
    case 503:
      return {
        title: 'Service Temporarily Unavailable',
        detail: body.detail || 'An upstream microservice is unavailable or its circuit breaker is open. Please retry.',
      };
    default:
      return { title: body.title || `HTTP ${err.status} Error`, detail };
  }
}

export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && !req.context.get(SKIP_GLOBAL_ERROR_TOAST)) {
        const parsed = extractApiErrorMessage(err);
        if (err.status === 409 || err.status === 400) {
          toast.warning(parsed.title, parsed.detail);
        } else {
          toast.error(parsed.title, parsed.detail);
        }
      }
      return throwError(() => err);
    }),
  );
};
