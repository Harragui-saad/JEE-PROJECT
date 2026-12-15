import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthSession, UserRole } from '../models/auth.model';
import { CustomerResponse } from '../models/customer.model';

const SESSION_STORAGE_KEY = 'ticketflow_auth_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly _session = signal<AuthSession | null>(this.loadStoredSession());

  readonly session = this._session.asReadonly();
  readonly isAuthenticated = computed(() => this._session() !== null);
  readonly role = computed<UserRole>(() => this._session()?.role ?? 'GUEST');
  readonly isAdmin = computed(() => this._session()?.role === 'ADMIN');
  readonly isCustomer = computed(() => this._session()?.role === 'CUSTOMER');
  readonly customerId = computed(() => this._session()?.customerId ?? null);

  loginAsCustomer(customer: CustomerResponse): void {
    const session: AuthSession = {
      role: 'CUSTOMER',
      displayName: `${customer.firstName} ${customer.lastName}`,
      email: customer.email,
      customerId: customer.id,
      token: this.generateClientSessionToken('CUSTOMER', customer.id),
      authenticatedAt: new Date().toISOString(),
    };
    this.persistSession(session);
  }

  loginAsAdmin(adminName = 'Organizer Admin', email = 'admin@ticketflow.local'): void {
    const session: AuthSession = {
      role: 'ADMIN',
      displayName: adminName,
      email,
      customerId: null,
      token: this.generateClientSessionToken('ADMIN', null),
      authenticatedAt: new Date().toISOString(),
    };
    this.persistSession(session);
  }

  updateCustomerDetails(customer: CustomerResponse): void {
    const current = this._session();
    if (!current || current.customerId !== customer.id) return;
    this.persistSession({
      ...current,
      displayName: `${customer.firstName} ${customer.lastName}`,
      email: customer.email,
    });
  }

  hasAnyRole(allowedRoles: UserRole[]): boolean {
    return allowedRoles.includes(this.role());
  }

  logout(redirectTo = '/events'): void {
    this._session.set(null);
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    void this.router.navigate([redirectTo]);
  }

  private persistSession(session: AuthSession): void {
    this._session.set(session);
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage errors
    }
  }

  private loadStoredSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<AuthSession>;
      if (parsed && (parsed.role === 'CUSTOMER' || parsed.role === 'ADMIN') && parsed.token) {
        return parsed as AuthSession;
      }
      return null;
    } catch {
      return null;
    }
  }

  private generateClientSessionToken(role: string, customerId: number | null): string {
    const payload = {
      sub: customerId ? `customer:${customerId}` : 'admin:organizer',
      role,
      customerId,
      iat: Math.floor(Date.now() / 1000),
      mode: 'client-session-pre-step-09',
    };
    const encodedPayload = btoa(JSON.stringify(payload));
    return `tf-session.${encodedPayload}`;
  }
}
