import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs';
import { UserRole } from '../models/auth.model';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export function roleGuard(...allowedRoles: UserRole[]): CanActivateFn {
  return (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const toast = inject(ToastService);

    return auth.whenReady().pipe(
      take(1),
      map(() => {
        if (!auth.isAuthenticated()) {
          toast.info('Sign In Required', 'Please sign in with an authorized role.');
          auth.login(state.url);
          return false;
        }
        if (auth.hasAnyRole(allowedRoles)) {
          return true;
        }
        toast.warning('Access Denied', 'Your current role does not permit access to that section.');
        return router.createUrlTree(['/unauthorized']);
      }),
    );
  };
}
