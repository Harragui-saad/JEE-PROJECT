import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SKIP_GLOBAL_ERROR_TOAST } from '../interceptors/http-context.tokens';
import {
  ConfigDemoResponse,
  CustomerRequest,
  CustomerResponse,
  WhoAmIResponse,
} from '../models/customer.model';

@Injectable({ providedIn: 'root' })
export class CustomerApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.gatewayBaseUrl}/customer-service/api/customers`;

  list(silent = false): Observable<CustomerResponse[]> {
    const context = silent
      ? new HttpContext().set(SKIP_GLOBAL_ERROR_TOAST, true)
      : undefined;
    return this.http.get<CustomerResponse[]>(this.baseUrl, { context });
  }

  get(id: number): Observable<CustomerResponse> {
    return this.http.get<CustomerResponse>(`${this.baseUrl}/${id}`);
  }

  create(payload: CustomerRequest): Observable<CustomerResponse> {
    return this.http.post<CustomerResponse>(this.baseUrl, payload);
  }

  update(id: number, payload: CustomerRequest): Observable<CustomerResponse> {
    return this.http.put<CustomerResponse>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  whoami(silent = false): Observable<WhoAmIResponse> {
    const context = silent
      ? new HttpContext().set(SKIP_GLOBAL_ERROR_TOAST, true)
      : undefined;
    return this.http.get<WhoAmIResponse>(`${this.baseUrl}/whoami`, { context });
  }

  configDemo(silent = false): Observable<ConfigDemoResponse> {
    const context = silent
      ? new HttpContext().set(SKIP_GLOBAL_ERROR_TOAST, true)
      : undefined;
    return this.http.get<ConfigDemoResponse>(`${this.baseUrl}/config-demo`, { context });
  }
}
