import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';

describe('Route Guards', () => {
  let auth: AuthService;
  const dummyRoute = {} as ActivatedRouteSnapshot;
  const dummyState = { url: '/admin/events' } as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    auth = TestBed.inject(AuthService);
  });

  it('authGuard redirects unauthenticated users to /login', () => {
    const result = TestBed.runInInjectionContext(() => authGuard(dummyRoute, dummyState));
    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toContain('/login');
  });

  it('roleGuard blocks CUSTOMER from ADMIN route', () => {
    auth.loginAsCustomer({
      id: 7,
      firstName: 'Ali',
      lastName: 'Bennani',
      email: 'ali@example.com',
      phone: null,
      createdAt: '2026-12-01T00:00:00Z',
    });

    const guard = roleGuard('ADMIN');
    const result = TestBed.runInInjectionContext(() => guard(dummyRoute, dummyState));
    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toContain('/unauthorized');
  });

  it('roleGuard allows ADMIN onto ADMIN route', () => {
    auth.loginAsAdmin();
    const guard = roleGuard('ADMIN');
    const result = TestBed.runInInjectionContext(() => guard(dummyRoute, dummyState));
    expect(result).toBeTrue();
  });
});
