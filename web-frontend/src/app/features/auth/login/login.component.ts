import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CustomerResponse } from '../../../core/models/customer.model';
import { AuthService } from '../../../core/services/auth.service';
import { CustomerApiService } from '../../../core/services/customer-api.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-shell">
      <div class="tf-card auth-card">
        <div class="auth-header">
          <h1>Sign in to TicketFlow</h1>
          <p>Select a Customer profile from <span class="tf-mono">customer-service</span> or open the Organizer Admin console.</p>
        </div>

        <div class="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="mode() === 'customer'"
            [class.active]="mode() === 'customer'"
            (click)="mode.set('customer')"
          >
            Customer
          </button>
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="mode() === 'admin'"
            [class.active]="mode() === 'admin'"
            (click)="mode.set('admin')"
          >
            Organizer / Admin
          </button>
        </div>

        @if (mode() === 'customer') {
          <form [formGroup]="customerForm" (ngSubmit)="signInByEmail()">
            <div class="tf-form-group">
              <label for="email">Customer Email</label>
              <input
                id="email"
                type="email"
                formControlName="email"
                placeholder="sara@example.com"
                autocomplete="email"
              />
              @if (customerForm.controls.email.touched && customerForm.controls.email.invalid) {
                <span class="tf-field-error">Please enter a valid email address.</span>
              }
            </div>

            @if (loginError()) {
              <div class="tf-alert tf-alert-warning">{{ loginError() }}</div>
            }

            <button
              type="submit"
              class="tf-btn tf-btn-primary full-width"
              [disabled]="loading()"
            >
              {{ loading() ? 'Checking customer-service...' : 'Sign In with Email' }}
            </button>
          </form>

          <div class="divider"><span>or choose an existing customer</span></div>

          @if (loadingCustomers()) {
            <p class="muted-note">Loading customers from API Gateway...</p>
          } @else if (customers().length > 0) {
            <div class="customer-list">
              @for (c of customers(); track c.id) {
                <button
                  type="button"
                  class="customer-pick"
                  (click)="pickCustomer(c)"
                >
                  <div>
                    <strong>{{ c.firstName }} {{ c.lastName }}</strong>
                    <span>{{ c.email }}</span>
                  </div>
                  <span class="tf-mono">#{{ c.id }}</span>
                </button>
              }
            </div>
          } @else {
            <p class="muted-note">No customers found yet. Create an account below to get started.</p>
          }

          <p class="auth-footer">
            New to TicketFlow?
            <a routerLink="/register" [queryParams]="{ returnUrl: returnUrl() }" class="link">
              Create a customer account
            </a>
          </p>
        } @else {
          <div class="tf-alert tf-alert-info">
            <strong>Role-Based Session Mode:</strong> The current backend microservices do not enforce
            Keycloak/JWT yet (<span class="tf-mono">step-09-security</span> on the roadmap). Signing in as
            <strong>ADMIN</strong> unlocks the Organizer Event Manager, Customer Directory, All Bookings,
            and Gateway Diagnostics UI.
          </div>

          <form [formGroup]="adminForm" (ngSubmit)="signInAsAdmin()">
            <div class="tf-form-group">
              <label for="adminName">Organizer Display Name</label>
              <input id="adminName" type="text" formControlName="displayName" />
            </div>

            <div class="tf-form-group">
              <label for="adminEmail">Organizer Email</label>
              <input id="adminEmail" type="email" formControlName="email" />
            </div>

            <button
              type="submit"
              class="tf-btn tf-btn-primary full-width"
              [disabled]="adminForm.invalid"
            >
              Enter Organizer Admin Console
            </button>
          </form>
        }
      </div>
    </div>
  `,
  styles: [`
    .auth-shell {
      display: flex;
      justify-content: center;
      padding-top: 1.25rem;
    }
    .auth-card {
      width: 100%;
      max-width: 480px;
      padding: 1.75rem;
    }
    .auth-header {
      margin-bottom: 1.25rem;
      h1 { margin: 0 0 0.35rem; font-size: 1.45rem; }
      p { margin: 0; color: var(--tf-text-muted); font-size: 0.9rem; }
    }
    .tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.4rem;
      background: var(--tf-surface-muted);
      border: 1px solid var(--tf-border);
      border-radius: var(--tf-radius-sm);
      padding: 0.25rem;
      margin-bottom: 1.25rem;

      button {
        border: none;
        background: transparent;
        padding: 0.5rem;
        border-radius: 6px;
        font-weight: 600;
        font-size: 0.88rem;
        color: var(--tf-text-muted);
        cursor: pointer;

        &.active {
          background: var(--tf-surface);
          color: var(--tf-primary);
          box-shadow: var(--tf-shadow);
        }
      }
    }
    .full-width { width: 100%; }
    .divider {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin: 1.25rem 0 0.85rem;
      color: var(--tf-text-muted);
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;

      &::before, &::after {
        content: '';
        flex: 1;
        height: 1px;
        background: var(--tf-border);
      }
    }
    .customer-list {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      max-height: 220px;
      overflow-y: auto;
    }
    .customer-pick {
      display: flex;
      align-items: center;
      justify-content: space-between;
      text-align: left;
      padding: 0.6rem 0.85rem;
      border: 1px solid var(--tf-border);
      border-radius: var(--tf-radius-sm);
      background: var(--tf-surface-muted);
      cursor: pointer;
      transition: border-color 0.15s ease, background-color 0.15s ease;

      &:hover {
        border-color: var(--tf-primary);
        background: var(--tf-primary-soft);
      }

      strong { display: block; font-size: 0.88rem; }
      span { font-size: 0.78rem; color: var(--tf-text-muted); }
    }
    .muted-note {
      text-align: center;
      color: var(--tf-text-muted);
      font-size: 0.86rem;
    }
    .auth-footer {
      margin: 1.25rem 0 0;
      text-align: center;
      font-size: 0.88rem;
      color: var(--tf-text-muted);
    }
    .link {
      color: var(--tf-primary);
      font-weight: 600;
      &:hover { text-decoration: underline; }
    }
  `],
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly customerApi = inject(CustomerApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly mode = signal<'customer' | 'admin'>('customer');
  readonly loading = signal(false);
  readonly loadingCustomers = signal(false);
  readonly customers = signal<CustomerResponse[]>([]);
  readonly loginError = signal<string | null>(null);
  readonly returnUrl = signal('/events');

  readonly customerForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly adminForm = this.fb.nonNullable.group({
    displayName: ['TicketFlow Organizer', [Validators.required]],
    email: ['admin@ticketflow.local', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    const returnParam = this.route.snapshot.queryParamMap.get('returnUrl');
    if (returnParam) {
      this.returnUrl.set(returnParam);
    }
    this.loadCustomers();
  }

  private loadCustomers(): void {
    this.loadingCustomers.set(true);
    this.customerApi.list(true).subscribe({
      next: (list) => {
        this.customers.set(list);
        this.loadingCustomers.set(false);
      },
      error: () => this.loadingCustomers.set(false),
    });
  }

  signInByEmail(): void {
    if (this.customerForm.invalid) {
      this.customerForm.markAllAsTouched();
      return;
    }
    const email = this.customerForm.controls.email.value.trim().toLowerCase();
    this.loginError.set(null);
    this.loading.set(true);

    this.customerApi.list().subscribe({
      next: (list) => {
        this.loading.set(false);
        this.customers.set(list);
        const match = list.find((c) => c.email.toLowerCase() === email);
        if (!match) {
          this.loginError.set(`No customer found with email "${email}". Please register first.`);
          return;
        }
        this.pickCustomer(match);
      },
      error: () => this.loading.set(false),
    });
  }

  pickCustomer(customer: CustomerResponse): void {
    this.auth.loginAsCustomer(customer);
    this.toast.success('Signed In', `Welcome back, ${customer.firstName} ${customer.lastName}.`);
    void this.router.navigateByUrl(this.returnUrl());
  }

  signInAsAdmin(): void {
    if (this.adminForm.invalid) return;
    const { displayName, email } = this.adminForm.getRawValue();
    this.auth.loginAsAdmin(displayName.trim(), email.trim());
    this.toast.success('Admin Session Active', 'Signed in with Organizer/Admin access.');
    const target = this.returnUrl() !== '/events' ? this.returnUrl() : '/admin';
    void this.router.navigateByUrl(target);
  }
}
