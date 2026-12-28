import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { fakeOidc, tokenFor } from '../testing/auth-test-helpers';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { gatewayRequestInterceptor } from './gateway-request.interceptor';
import { httpErrorInterceptor } from './http-error.interceptor';

describe('HTTP Interceptors', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let auth: AuthService;
  let toast: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: OidcSecurityService, useValue: fakeOidc() },
        provideHttpClient(withInterceptors([gatewayRequestInterceptor, httpErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    toast = TestBed.inject(ToastService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('attaches X-Correlation-Id and the bearer token of the signed-in user', () => {
    const token = tokenFor('salma', 'CUSTOMER', 12);
    auth.applyToken(token);

    http.get('/event-service/api/events').subscribe();

    const req = httpMock.expectOne('/event-service/api/events');
    expect(req.request.headers.has('X-Correlation-Id')).toBeTrue();
    expect(req.request.headers.get('X-User-Role')).toBe('CUSTOMER');
    expect(req.request.headers.get('X-Customer-Id')).toBe('12');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    req.flush([]);
  });

  it('surfaces RFC 9457 ProblemDetail 409 conflicts via ToastService', () => {
    http.post('/booking-service/api/bookings', { eventId: 1, customerId: 1, quantity: 5 }).subscribe({
      error: () => {
        // expected
      },
    });

    const req = httpMock.expectOne('/booking-service/api/bookings');
    req.flush(
      { status: 409, title: 'Conflict', detail: 'Not enough seats left for this event' },
      { status: 409, statusText: 'Conflict' },
    );

    expect(toast.toasts().length).toBe(1);
    expect(toast.toasts()[0].variant).toBe('warning');
    expect(toast.toasts()[0].detail).toContain('Not enough seats left');
  });
});
