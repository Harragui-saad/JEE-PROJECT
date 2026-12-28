import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CustomerResponse } from '../../../core/models/customer.model';
import { AuthService } from '../../../core/services/auth.service';
import { CustomerApiService } from '../../../core/services/customer-api.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-customer-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePipe, ConfirmDialogComponent],
  template: `
    <div class="tf-page-header">
      <div>
        <h1>My Customer Profile</h1>
        <p>Manage your account stored in <span class="tf-mono">customer-service</span>.</p>
      </div>
    </div>

    @if (loading()) {
      <div class="tf-card loading-box">Loading profile...</div>
    } @else {
      @if (customer(); as c) {
        <div class="profile-grid">
        <section class="tf-card">
          <h2>Profile Details</h2>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="row-2">
              <div class="tf-form-group">
                <label for="firstName">First Name</label>
                <input id="firstName" type="text" formControlName="firstName" />
                @if (form.controls.firstName.touched && form.controls.firstName.invalid) {
                  <span class="tf-field-error">First name is required.</span>
                }
              </div>

              <div class="tf-form-group">
                <label for="lastName">Last Name</label>
                <input id="lastName" type="text" formControlName="lastName" />
                @if (form.controls.lastName.touched && form.controls.lastName.invalid) {
                  <span class="tf-field-error">Last name is required.</span>
                }
              </div>
            </div>

            <div class="tf-form-group">
              <label for="email">Email</label>
              <input id="email" type="email" formControlName="email" />
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <span class="tf-field-error">A valid email is required.</span>
              }
            </div>

            <div class="tf-form-group">
              <label for="phone">Phone</label>
              <input id="phone" type="tel" formControlName="phone" placeholder="+212600000000" />
            </div>

            <div class="form-actions">
              <button type="submit" class="tf-btn tf-btn-primary" [disabled]="saving() || form.invalid">
                {{ saving() ? 'Saving...' : 'Save Changes' }}
              </button>
            </div>
          </form>
        </section>

        <aside class="tf-card side-card">
          <h3>Account Metadata</h3>
          <dl class="meta-list">
            <div>
              <dt>Customer ID</dt>
              <dd class="tf-mono">#{{ c.id }}</dd>
            </div>
            <div>
              <dt>Member Since</dt>
              <dd>{{ c.createdAt | date:'medium' }}</dd>
            </div>
          </dl>

          <hr />

          <h3>Danger Zone</h3>
          <p class="danger-note">
            Deleting your customer profile permanently removes it from <span class="tf-mono">customer-service</span>
            and signs you out.
          </p>
          <button
            type="button"
            class="tf-btn tf-btn-danger"
            [disabled]="deleting()"
            (click)="confirmDeleteOpen.set(true)"
          >
            {{ deleting() ? 'Deleting...' : 'Delete My Account' }}
          </button>
        </aside>
        </div>
      }
    }

    <app-confirm-dialog
      [open]="confirmDeleteOpen()"
      title="Delete Customer Account"
      message="Are you sure you want to permanently delete your profile from customer-service?"
      confirmLabel="Delete Account"
      (confirmed)="deleteAccount()"
      (cancelled)="confirmDeleteOpen.set(false)"
    />
  `,
  styles: [`
    .loading-box {
      padding: 2.5rem;
      text-align: center;
      color: var(--tf-text-muted);
    }
    .profile-grid {
      display: grid;
      grid-template-columns: 1.5fr 1fr;
      gap: 1.5rem;
      align-items: start;
    }
    h2, h3 {
      margin: 0 0 1rem;
    }
    .row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.85rem;
    }
    .form-actions {
      display: flex;
      justify-content: flex-end;
    }
    .meta-list {
      margin: 0;
      display: grid;
      gap: 0.75rem;

      dt {
        font-size: 0.78rem;
        text-transform: uppercase;
        color: var(--tf-text-muted);
      }
      dd {
        margin: 0.15rem 0 0;
        font-weight: 600;
      }
    }
    hr {
      border: none;
      border-top: 1px solid var(--tf-border);
      margin: 1.25rem 0;
    }
    .danger-note {
      color: var(--tf-text-muted);
      font-size: 0.86rem;
      margin: 0 0 0.85rem;
    }

    @media (max-width: 820px) {
      .profile-grid, .row-2 { grid-template-columns: 1fr; }
    }
  `],
})
export class CustomerProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly customerApi = inject(CustomerApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly customer = signal<CustomerResponse | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly confirmDeleteOpen = signal(false);

  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
  });

  ngOnInit(): void {
    const id = this.auth.customerId();
    if (!id) {
      this.loading.set(false);
      return;
    }

    this.customerApi.get(id).subscribe({
      next: (c) => {
        this.customer.set(c);
        this.form.patchValue({
          firstName: c.firstName,
          lastName: c.lastName,
          email: c.email,
          phone: c.phone ?? '',
        });
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.auth.logout('/login');
      },
    });
  }

  save(): void {
    const current = this.customer();
    if (!current || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);

    this.customerApi
      .update(current.id, {
        firstName: raw.firstName.trim(),
        lastName: raw.lastName.trim(),
        email: raw.email.trim(),
        phone: raw.phone.trim() || null,
      })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.customer.set(updated);
          this.auth.updateCustomerDetails(updated);
          this.toast.success('Profile Updated', 'Your customer details were saved.');
        },
        error: () => this.saving.set(false),
      });
  }

  deleteAccount(): void {
    const current = this.customer();
    if (!current) return;
    this.confirmDeleteOpen.set(false);
    this.deleting.set(true);

    this.customerApi.delete(current.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.toast.info('Account Deleted', 'Your customer profile has been removed.');
        this.auth.logout('/events');
      },
      error: () => this.deleting.set(false),
    });
  }
}
