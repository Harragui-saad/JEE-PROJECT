import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="tf-page-header">
      <div>
        <h1>Organizer &amp; Admin Console</h1>
        <p>Manage events lifecycle, customer directory, reservations, and API Gateway diagnostics.</p>
      </div>
    </div>

    <nav class="subnav" aria-label="Admin sections">
      <a routerLink="events" routerLinkActive="active">Events Management</a>
      <a routerLink="customers" routerLinkActive="active">Customers Directory</a>
      <a routerLink="bookings" routerLinkActive="active">All Bookings</a>
      <a routerLink="diagnostics" routerLinkActive="active">Gateway &amp; Diagnostics</a>
    </nav>

    <router-outlet />
  `,
  styles: [`
    .subnav {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      margin-bottom: 1.5rem;
      padding: 0.35rem;
      background: var(--tf-surface);
      border: 1px solid var(--tf-border);
      border-radius: var(--tf-radius);

      a {
        padding: 0.5rem 0.95rem;
        border-radius: var(--tf-radius-sm);
        font-size: 0.88rem;
        font-weight: 600;
        color: var(--tf-text-muted);
        transition: background-color 0.15s ease, color 0.15s ease;

        &:hover {
          background: var(--tf-surface-muted);
          color: var(--tf-text);
        }

        &.active {
          background: var(--tf-primary);
          color: #fff;
        }
      }
    }
  `],
})
export class AdminDashboardComponent {}
