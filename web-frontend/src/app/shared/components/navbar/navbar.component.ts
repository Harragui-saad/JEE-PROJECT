import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DiagnosticsApiService } from '../../../core/services/diagnostics-api.service';
import { NotificationBellComponent } from '../notification-bell/notification-bell.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, StatusBadgeComponent, NotificationBellComponent],
  template: `
    <header class="navbar">
      <div class="tf-container nav-inner">
        <div class="nav-left">
          <a routerLink="/events" class="brand">
            <span class="brand-mark">TF</span>
            <span class="brand-name">TicketFlow</span>
          </a>

          <button
            type="button"
            class="mobile-toggle tf-btn tf-btn-secondary tf-btn-sm"
            (click)="mobileOpen.set(!mobileOpen())"
            [attr.aria-expanded]="mobileOpen()"
            aria-label="Toggle navigation"
          >
            ☰
          </button>
        </div>

        <nav class="nav-links" [class.open]="mobileOpen()" (click)="mobileOpen.set(false)">
          <a routerLink="/events" routerLinkActive="active">Events Catalog</a>

          @if (auth.isAuthenticated()) {
            <a routerLink="/my-bookings" routerLinkActive="active">
              {{ auth.isAdmin() ? 'Bookings' : 'My Bookings' }}
            </a>
          }

          @if (auth.isCustomer()) {
            <a routerLink="/profile" routerLinkActive="active">My Profile</a>
          }

          @if (auth.isOrganizer()) {
            <a routerLink="/admin" routerLinkActive="active">Organizer Console</a>
          }
        </nav>

        <div class="nav-right">
          <span
            class="gateway-pill"
            [class.up]="gatewayUp() === true"
            [class.down]="gatewayUp() === false"
            title="API Gateway (:8080) status"
          >
            <span class="dot"></span>
            Gateway {{ gatewayUp() === null ? '...' : gatewayUp() ? 'UP' : 'OFFLINE' }}
          </span>

          @if (auth.session(); as session) {
            <div class="user-chip">
              <app-notification-bell />
              <div class="user-meta">
                <span class="user-name">{{ session.displayName }}</span>
                <app-status-badge [status]="session.role" />
              </div>
              <button
                type="button"
                class="tf-btn tf-btn-secondary tf-btn-sm"
                (click)="auth.logout()"
              >
                Sign Out
              </button>
            </div>
          } @else {
            <div class="auth-actions">
              <a routerLink="/login" class="tf-btn tf-btn-secondary tf-btn-sm">Sign In</a>
              <a routerLink="/register" class="tf-btn tf-btn-primary tf-btn-sm">Register</a>
            </div>
          }
        </div>
      </div>
    </header>
  `,
  styles: [`
    .navbar {
      position: sticky;
      top: 0;
      z-index: 900;
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--tf-border);
    }
    .nav-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      min-height: 64px;
      flex-wrap: wrap;
      padding-top: 0.4rem;
      padding-bottom: 0.4rem;
    }
    .nav-left {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      font-weight: 800;
      font-size: 1.15rem;
      letter-spacing: -0.02em;
    }
    .brand-mark {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: linear-gradient(135deg, #4f46e5, #7c3aed);
      color: #fff;
      font-size: 0.85rem;
      font-weight: 800;
    }
    .mobile-toggle {
      display: none;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 0.35rem;

      a {
        padding: 0.45rem 0.8rem;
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
          background: var(--tf-primary-soft);
          color: var(--tf-primary);
        }
      }
    }
    .nav-right {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .gateway-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.28rem 0.65rem;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 700;
      background: #f1f5f9;
      color: #475569;

      .dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #94a3b8;
      }

      &.up {
        background: var(--tf-success-soft);
        color: #065f46;
        .dot { background: var(--tf-success); }
      }

      &.down {
        background: var(--tf-danger-soft);
        color: #991b1b;
        .dot { background: var(--tf-danger); }
      }
    }
    .user-chip {
      display: flex;
      align-items: center;
      gap: 0.6rem;
    }
    .user-meta {
      display: flex;
      align-items: center;
      gap: 0.45rem;
    }
    .user-name {
      font-size: 0.86rem;
      font-weight: 600;
    }
    .auth-actions {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    @media (max-width: 860px) {
      .mobile-toggle { display: inline-flex; }
      .nav-links {
        display: none;
        width: 100%;
        order: 3;
        flex-direction: column;
        align-items: stretch;
        padding: 0.5rem 0;
        border-top: 1px solid var(--tf-border);
      }
      .nav-links.open { display: flex; }
      .gateway-pill { display: none; }
    }
  `],
})
export class NavbarComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly diagnostics = inject(DiagnosticsApiService);

  readonly mobileOpen = signal(false);
  readonly gatewayUp = signal<boolean | null>(null);

  ngOnInit(): void {
    this.diagnostics.gatewayHealth().subscribe({
      next: (res) => this.gatewayUp.set(res.status === 'UP'),
      error: () => this.gatewayUp.set(false),
    });
  }
}
