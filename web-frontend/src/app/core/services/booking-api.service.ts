import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SKIP_GLOBAL_ERROR_TOAST } from '../interceptors/http-context.tokens';
import { BookingRequest, BookingResponse } from '../models/booking.model';

@Injectable({ providedIn: 'root' })
export class BookingApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.gatewayBaseUrl}/booking-service/api/bookings`;

  create(payload: BookingRequest): Observable<BookingResponse> {
    return this.http.post<BookingResponse>(this.baseUrl, payload);
  }

  list(customerId?: number, silent = false): Observable<BookingResponse[]> {
    let params = new HttpParams();
    if (customerId !== undefined && customerId !== null) {
      params = params.set('customerId', String(customerId));
    }
    const context = silent
      ? new HttpContext().set(SKIP_GLOBAL_ERROR_TOAST, true)
      : undefined;
    return this.http.get<BookingResponse[]>(this.baseUrl, { params, context });
  }

  get(id: number): Observable<BookingResponse> {
    return this.http.get<BookingResponse>(`${this.baseUrl}/${id}`);
  }

  cancel(id: number): Observable<BookingResponse> {
    return this.http.post<BookingResponse>(`${this.baseUrl}/${id}/cancel`, {});
  }
}
