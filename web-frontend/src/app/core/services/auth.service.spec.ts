import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { fakeOidc, tokenFor } from '../testing/auth-test-helpers';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: OidcSecurityService, useValue: fakeOidc() },
        { provide: HttpClient, useValue: {} },
      ],
    });
    service = TestBed.inject(AuthService);
  });

  it('is a guest until a token is applied', () => {
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.role()).toBe('GUEST');
  });

  it('reads the realm role and the customer id from the token', () => {
    service.applyToken(tokenFor('salma', 'CUSTOMER', 1));

    expect(service.role()).toBe('CUSTOMER');
    expect(service.customerId()).toBe(1);
    expect(service.isAdmin()).toBeFalse();
    expect(service.hasAnyRole(['CUSTOMER', 'ADMIN'])).toBeTrue();
  });

  it('gives organizers the organizer console but not the admin-only views', () => {
    service.applyToken(tokenFor('karim', 'ORGANIZER'));

    expect(service.isOrganizer()).toBeTrue();
    expect(service.isAdmin()).toBeFalse();
    expect(service.customerId()).toBeNull();
  });

  it('clears the session when the token is missing or unreadable', () => {
    service.applyToken(tokenFor('amina', 'ADMIN'));
    service.applyToken('not-a-jwt');

    expect(service.isAuthenticated()).toBeFalse();
  });
});
