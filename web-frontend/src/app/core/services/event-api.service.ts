import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SKIP_GLOBAL_ERROR_TOAST } from '../interceptors/http-context.tokens';
import { EventRequest, EventResponse } from '../models/event.model';

const KNOWN_IDS_STORAGE_KEY = 'ticketflow_known_event_ids';

@Injectable({ providedIn: 'root' })
export class EventApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.gatewayBaseUrl}/event-service/api/events`;

  /**
   * Public catalog: returns only PUBLISHED events, ordered by startsAt ASC.
   */
  listPublished(venue?: string, silent = false): Observable<EventResponse[]> {
    let params = new HttpParams();
    if (venue && venue.trim().length > 0) {
      params = params.set('venue', venue.trim());
    }
    const context = silent
      ? new HttpContext().set(SKIP_GLOBAL_ERROR_TOAST, true)
      : undefined;
    return this.http.get<EventResponse[]>(this.baseUrl, { params, context }).pipe(
      tap((events) => events.forEach((e) => this.rememberEventId(e.id))),
    );
  }

  /**
   * Returns a single event regardless of status (DRAFT, PUBLISHED, or CLOSED).
   */
  get(id: number, silent = false): Observable<EventResponse> {
    const context = silent
      ? new HttpContext().set(SKIP_GLOBAL_ERROR_TOAST, true)
      : undefined;
    return this.http.get<EventResponse>(`${this.baseUrl}/${id}`, { context }).pipe(
      tap((e) => this.rememberEventId(e.id)),
    );
  }

  /** The events of the connected organizer, whatever their status (GET /api/events/mine). */
  listMine(): Observable<EventResponse[]> {
    return this.http.get<EventResponse[]>(`${this.baseUrl}/mine`).pipe(
      tap((events) => events.forEach((e) => this.rememberEventId(e.id))),
    );
  }

  create(payload: EventRequest): Observable<EventResponse> {
    return this.http.post<EventResponse>(this.baseUrl, payload).pipe(
      tap((e) => this.rememberEventId(e.id)),
    );
  }

  update(id: number, payload: EventRequest): Observable<EventResponse> {
    return this.http.put<EventResponse>(`${this.baseUrl}/${id}`, payload).pipe(
      tap((e) => this.rememberEventId(e.id)),
    );
  }

  publish(id: number): Observable<EventResponse> {
    return this.http.post<EventResponse>(`${this.baseUrl}/${id}/publish`, {}).pipe(
      tap((e) => this.rememberEventId(e.id)),
    );
  }

  close(id: number): Observable<EventResponse> {
    return this.http.post<EventResponse>(`${this.baseUrl}/${id}/close`, {}).pipe(
      tap((e) => this.rememberEventId(e.id)),
    );
  }

  /**
   * Because event-service's GET /api/events returns only PUBLISHED events and has no
   * GET /api/events/all endpoint, the organizer portal tracks created/inspected event IDs
   * locally so DRAFT and CLOSED events can be reloaded via GET /api/events/{id}.
   */
  getKnownEventIds(): number[] {
    try {
      const raw = localStorage.getItem(KNOWN_IDS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is number => typeof id === 'number' && id > 0)
        : [];
    } catch {
      return [];
    }
  }

  rememberEventId(id: number): void {
    if (!id || id <= 0) return;
    try {
      const current = new Set(this.getKnownEventIds());
      current.add(id);
      localStorage.setItem(KNOWN_IDS_STORAGE_KEY, JSON.stringify([...current].sort((a, b) => a - b)));
    } catch {
      // Ignore storage quota errors
    }
  }

  forgetEventId(id: number): void {
    try {
      const filtered = this.getKnownEventIds().filter((item) => item !== id);
      localStorage.setItem(KNOWN_IDS_STORAGE_KEY, JSON.stringify(filtered));
    } catch {
      // Ignore storage errors
    }
  }
}
