import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { catchError, Observable, of, ReplaySubject, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthSession, UserRole } from '../models/auth.model';
import { CustomerResponse } from '../models/customer.model';

const RETURN_URL_KEY = 'ticketflow_return_url';

/** The claims of the Keycloak access token that the front-end uses. */
interface TokenClaims {
  preferred_username?: string;
  name?: string;
  email?: string;
  iat?: number;
  customer_id?: number | string;
  realm_access?: { roles?: string[] };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly oidc = inject(OidcSecurityService);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);

  private readonly _session = signal<AuthSession | null>(null);
  private readonly ready$ = new ReplaySubject<void>(1);

  readonly session = this._session.asReadonly();
  readonly isAuthenticated = computed(() => this._session() !== null);
  readonly role = computed<UserRole>(() => this._session()?.role ?? 'GUEST');
  /** A real administrator: sees every booking. */
  readonly isAdmin = computed(() => this._session()?.role === 'ADMIN');
  /** An organizer or an administrator: manages events. */
  readonly isOrganizer = computed(() => {
    const role = this._session()?.role;
    return role === 'ORGANIZER' || role === 'ADMIN';
  });
  readonly isCustomer = computed(() => this._session()?.role === 'CUSTOMER');
  readonly customerId = computed(() => this._session()?.customerId ?? null);

  /**
   * Reads the Keycloak callback (after a login) or the existing Keycloak session.
   * Called once, from AppComponent. Guards wait for whenReady() before deciding.
   */
  init(): void {
    this.oidc
      .checkAuth()
      .pipe(
        switchMap(({ isAuthenticated, accessToken }) => {
          this.applyToken(isAuthenticated ? accessToken : null);
          return this.linkCustomerProfile();
        }),
        catchError(() => {
          this.applyToken(null);
          return of(null);
        }),
      )
      .subscribe(() => this.finishInit());
  }

  /** Emits once, when init() is over. */
  whenReady(): Observable<void> {
    return this.ready$.asObservable();
  }

  /** Sends the user to the Keycloak login page; they come back to returnUrl. */
  login(returnUrl = '/events'): void {
    try {
      sessionStorage.setItem(RETURN_URL_KEY, returnUrl);
    } catch {
      // storage unavailable: the user lands on the default page
    }
    this.oidc.authorize();
  }

  /** Clears the local session, then ends the Keycloak session. */
  logout(_redirectTo?: string): void {
    this._session.set(null);
    this.oidc.logoff().subscribe();
  }

  hasAnyRole(allowedRoles: UserRole[]): boolean {
    return allowedRoles.includes(this.role());
  }

  updateCustomerDetails(customer: CustomerResponse): void {
    const current = this._session();
    if (!current || current.customerId !== customer.id) return;
    this._session.set({
      ...current,
      displayName: `${customer.firstName} ${customer.lastName}`,
      email: customer.email,
    });
  }

  /** Builds the session from the access token. Public so that tests can apply a token directly. */
  applyToken(token: string | null): void {
    const claims = token ? decodeClaims(token) : null;
    const roles = claims?.realm_access?.roles ?? [];
    const role: AuthSession['role'] | null = roles.includes('ADMIN')
      ? 'ADMIN'
      : roles.includes('ORGANIZER')
        ? 'ORGANIZER'
        : roles.includes('CUSTOMER')
          ? 'CUSTOMER'
          : null;

    if (!token || !claims || !role) {
      this._session.set(null);
      return;
    }

    const customerId = Number(claims.customer_id);
    this._session.set({
      role,
      displayName: claims.name || claims.preferred_username || 'Utilisateur',
      email: claims.email ?? '',
      customerId: role === 'CUSTOMER' && Number.isFinite(customerId) ? customerId : null,
      token,
      authenticatedAt: new Date((claims.iat ?? Date.now() / 1000) * 1000).toISOString(),
    });
  }

  /**
   * A CUSTOMER account is linked to its customer-service record by e-mail. The record is created
   * on the first sign-in, so that bookings can reference a real customer id.
   */
  private linkCustomerProfile(): Observable<unknown> {
    const current = this._session();
    if (!current || current.role !== 'CUSTOMER' || current.customerId !== null) {
      return of(null);
    }
    const base = `${environment.gatewayBaseUrl}/customer-service/api/customers`;
    return this.http.get<CustomerResponse[]>(base).pipe(
      switchMap((customers) => {
        const existing = customers.find((c) => c.email.toLowerCase() === current.email.toLowerCase());
        if (existing) return of(existing);
        return this.http.post<CustomerResponse>(base, {
          firstName: current.displayName,
          lastName: 'TicketFlow',
          email: current.email,
          phone: null,
        });
      }),
      tap((customer) => {
        const session = this._session();
        if (session) this._session.set({ ...session, customerId: customer.id });
      }),
    );
  }

  private finishInit(): void {
    this.ready$.next();
    try {
      const returnUrl = sessionStorage.getItem(RETURN_URL_KEY);
      if (returnUrl && this.isAuthenticated()) {
        sessionStorage.removeItem(RETURN_URL_KEY);
        void this.router.navigateByUrl(returnUrl);
      }
    } catch {
      // storage unavailable
    }
  }
}

/** Reads the payload of a JWT (no signature check: the gateway already validated the token). */
function decodeClaims(token: string): TokenClaims | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    return JSON.parse(json) as TokenClaims;
  } catch {
    return null;
  }
}
