import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/** Waits for the startup check, then sends an anonymous user to the Keycloak login page. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);

  return auth.whenReady().pipe(
    take(1),
    map(() => {
      if (auth.isAuthenticated()) {
        return true;
      }
      toast.info('Authentication Required', 'Please sign in to access this page.');
      auth.login(state.url);
      return false;
    }),
  );
};

/** The login page is for anonymous users only. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.whenReady().pipe(
    take(1),
    map(() => {
      if (!auth.isAuthenticated()) {
        return true;
      }
      return router.createUrlTree([auth.isOrganizer() ? '/admin' : '/events']);
    }),
  );
};
