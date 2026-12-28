import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'events' },
  {
    path: 'events',
    loadComponent: () =>
      import('./features/events/event-catalog/event-catalog.component').then(
        (m) => m.EventCatalogComponent,
      ),
  },
  {
    path: 'events/:id',
    loadComponent: () =>
      import('./features/events/event-detail/event-detail.component').then(
        (m) => m.EventDetailComponent,
      ),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'unauthorized',
    loadComponent: () =>
      import('./features/auth/unauthorized/unauthorized.component').then(
        (m) => m.UnauthorizedComponent,
      ),
  },
  {
    path: 'my-bookings',
    canActivate: [authGuard, roleGuard('CUSTOMER', 'ADMIN')],
    loadComponent: () =>
      import('./features/bookings/my-bookings/my-bookings.component').then(
        (m) => m.MyBookingsComponent,
      ),
  },
  {
    path: 'profile',
    canActivate: [authGuard, roleGuard('CUSTOMER')],
    loadComponent: () =>
      import('./features/profile/customer-profile/customer-profile.component').then(
        (m) => m.CustomerProfileComponent,
      ),
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard('ORGANIZER', 'ADMIN')],
    loadComponent: () =>
      import('./features/admin/admin-dashboard/admin-dashboard.component').then(
        (m) => m.AdminDashboardComponent,
      ),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'events' },
      {
        path: 'events',
        loadComponent: () =>
          import('./features/admin/admin-events/admin-events.component').then(
            (m) => m.AdminEventsComponent,
          ),
      },
      {
        path: 'customers',
        loadComponent: () =>
          import('./features/admin/admin-customers/admin-customers.component').then(
            (m) => m.AdminCustomersComponent,
          ),
      },
      {
        path: 'bookings',
        loadComponent: () =>
          import('./features/bookings/my-bookings/my-bookings.component').then(
            (m) => m.MyBookingsComponent,
          ),
      },
      {
        path: 'diagnostics',
        loadComponent: () =>
          import('./features/admin/admin-diagnostics/admin-diagnostics.component').then(
            (m) => m.AdminDiagnosticsComponent,
          ),
      },
    ],
  },
  { path: '**', redirectTo: 'events' },
];
