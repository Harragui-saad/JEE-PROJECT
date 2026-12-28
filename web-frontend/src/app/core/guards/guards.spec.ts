import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { Observable } from 'rxjs';
import { fakeOidc, tokenFor } from '../testing/auth-test-helpers';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';

function resolve<T>(result: Observable<T> | T): T {
  if (result instanceof Observable) {
    let value!: T;
    result.subscribe((v) => (value = v));
    return value;
  }
  return result;
}

describe('Route Guards', () => {
  let auth: AuthService;
  const dummyRoute = {} as ActivatedRouteSnapshot;
  const dummyState = { url: '/admin/events' } as RouterStateSnapshot;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: OidcSecurityService, useValue: fakeOidc() },
        { provide: HttpClient, useValue: {} },
      ],
    });
    auth = TestBed.inject(AuthService);
    auth.init(); // the startup check, which finds no session here
  });

  it('authGuard sends an anonymous user to the Keycloak login (blocked, no URL tree)', () => {
    const result = resolve(TestBed.runInInjectionContext(() => authGuard(dummyRoute, dummyState)));
    expect(result).toBeFalse();
    expect(sessionStorage.getItem('ticketflow_return_url')).toBe('/admin/events');
  });

  it('roleGuard blocks a CUSTOMER from an organizer route', () => {
    auth.applyToken(tokenFor('salma', 'CUSTOMER', 1));
    const guard = roleGuard('ORGANIZER', 'ADMIN');
    const result = resolve(TestBed.runInInjectionContext(() => guard(dummyRoute, dummyState)));
    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toContain('/unauthorized');
  });

  it('roleGuard lets an ORGANIZER onto an organizer route', () => {
    auth.applyToken(tokenFor('karim', 'ORGANIZER'));
    const guard = roleGuard('ORGANIZER', 'ADMIN');
    const result = resolve(TestBed.runInInjectionContext(() => guard(dummyRoute, dummyState)));
    expect(result).toBeTrue();
  });
});
