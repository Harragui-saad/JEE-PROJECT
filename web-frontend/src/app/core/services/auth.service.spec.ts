import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    service = TestBed.inject(AuthService);
  });

  it('starts as GUEST when no session is stored', () => {
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.role()).toBe('GUEST');
    expect(service.customerId()).toBeNull();
  });

  it('logs in as CUSTOMER and persists session', () => {
    service.loginAsCustomer({
      id: 42,
      firstName: 'Sara',
      lastName: 'Idrissi',
      email: 'sara@example.com',
      phone: null,
      createdAt: '2026-12-01T00:00:00Z',
    });

    expect(service.isAuthenticated()).toBeTrue();
    expect(service.isCustomer()).toBeTrue();
    expect(service.isAdmin()).toBeFalse();
    expect(service.customerId()).toBe(42);
    expect(service.hasAnyRole(['CUSTOMER', 'ADMIN'])).toBeTrue();
  });

  it('logs in as ADMIN and logs out cleanly', () => {
    service.loginAsAdmin('Organizer', 'org@ticketflow.local');
    expect(service.isAdmin()).toBeTrue();
    expect(service.customerId()).toBeNull();

    service.logout('/events');
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.role()).toBe('GUEST');
  });
});
