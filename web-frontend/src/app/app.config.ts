import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { authInterceptor, provideAuth } from 'angular-auth-oidc-client';
import { authConfig } from './core/auth/auth.config';
import { gatewayRequestInterceptor } from './core/interceptors/gateway-request.interceptor';
import { httpErrorInterceptor } from './core/interceptors/http-error.interceptor';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding()),
    provideAuth(authConfig),
    provideHttpClient(
      withInterceptors([authInterceptor(), gatewayRequestInterceptor, httpErrorInterceptor]),
    ),
  ],
};
