import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SKIP_GLOBAL_ERROR_TOAST } from '../interceptors/http-context.tokens';
import { ActuatorHealthResponse, GatewayRouteDefinition } from '../models/gateway.model';

@Injectable({ providedIn: 'root' })
export class DiagnosticsApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.gatewayBaseUrl;

  private silentContext(): HttpContext {
    return new HttpContext().set(SKIP_GLOBAL_ERROR_TOAST, true);
  }

  gatewayHealth(): Observable<ActuatorHealthResponse> {
    return this.http.get<ActuatorHealthResponse>(`${this.base}/actuator/health`, {
      context: this.silentContext(),
    });
  }

  gatewayRoutes(): Observable<GatewayRouteDefinition[]> {
    return this.http.get<GatewayRouteDefinition[]>(`${this.base}/actuator/gateway/routes`, {
      context: this.silentContext(),
    });
  }

  serviceHealth(serviceId: 'customer-service' | 'event-service' | 'booking-service'): Observable<ActuatorHealthResponse> {
    return this.http.get<ActuatorHealthResponse>(`${this.base}/${serviceId}/actuator/health`, {
      context: this.silentContext(),
    });
  }

  bookingCircuitBreakers(): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`${this.base}/booking-service/actuator/circuitbreakers`, {
      context: this.silentContext(),
    });
  }
}
