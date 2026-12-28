import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize, tap } from 'rxjs';
import { ApiTraceService } from '../services/api-trace.service';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

/**
 * Only calls to the TicketFlow API Gateway receive the correlation id and the bearer token.
 * Other origins (e.g. Keycloak's OIDC endpoints) must not get these custom headers,
 * otherwise the browser's CORS preflight fails.
 */
function isGatewayCall(url: string): boolean {
  if (url.startsWith('/')) {
    return true;
  }
  return environment.gatewayBaseUrl !== '' && url.startsWith(environment.gatewayBaseUrl);
}

export const gatewayRequestInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isGatewayCall(req.url)) {
    return next(req);
  }

  const auth = inject(AuthService);
  const trace = inject(ApiTraceService);

  const correlationId = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `tf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const startedAt = performance.now();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Correlation-Id': correlationId,
  };

  const session = auth.session();
  if (session) {
    headers['Authorization'] = `Bearer ${session.token}`;
    headers['X-User-Role'] = session.role;
    if (session.customerId !== null) {
      headers['X-Customer-Id'] = String(session.customerId);
    }
  }

  const enrichedRequest = req.clone({ setHeaders: headers });

  let status = 0;
  let servedBy: string | null = null;

  return next(enrichedRequest).pipe(
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) {
          status = event.status;
          servedBy = event.headers.get('X-Served-By');
        }
      },
      error: (err: { status?: number; headers?: { get: (k: string) => string | null } }) => {
        status = err?.status ?? 0;
        servedBy = err?.headers?.get?.('X-Served-By') ?? null;
      },
    }),
    finalize(() => {
      trace.record({
        id: correlationId,
        method: req.method,
        url: req.urlWithParams,
        correlationId,
        status,
        durationMs: Math.round(performance.now() - startedAt),
        servedBy,
        timestamp: new Date().toISOString(),
      });
    }),
  );
};
