import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CustomerApiService } from '../../../core/services/customer-api.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-shell">
      <div class="tf-card auth-card">
        <div class="auth-header">
          <h1>Create Customer Account</h1>
          <p>Registers your profile in <span class="tf-mono">customer-service</span> and signs you in.</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="row-2">
            <div class="tf-form-group">
              <label for="firstName">First Name</label>
              <input id="firstName" type="text" formControlName="firstName" placeholder="Sara" />
              @if (form.controls.firstName.touched && form.controls.firstName.invalid) {
                <span class="tf-field-error">First name is required.</span>
              }
            </div>

            <div class="tf-form-group">
              <label for="lastName">Last Name</label>
              <input id="lastName" type="text" formControlName="lastName" placeholder="Idrissi" />
              @if (form.controls.lastName.touched && form.controls.lastName.invalid) {
                <span class="tf-field-error">Last name is required.</span>
              }
            </div>
          </div>

          <div class="tf-form-group">
            <label for="email">Email Address</label>
            <input id="email" type="email" formControlName="email" placeholder="sara@example.com" />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <span class="tf-field-error">A valid email address is required.</span>
            }
          </div>

          <div class="tf-form-group">
            <label for="phone">Phone (optional)</label>
            <input id="phone" type="tel" formControlName="phone" placeholder="+212600000000" />
          </div>

          <button type="submit" class="tf-btn tf-btn-primary full-width" [disabled]="submitting()">
            {{ submitting() ? 'Creating account...' : 'Register & Continue' }}
          </button>
        </form>

        <p class="auth-footer">
          Already registered?
          <a routerLink="/login" [queryParams]="{ returnUrl: returnUrl() }" class="link">Sign in</a>
        </p>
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
    .row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.85rem;
    }
    .full-width { width: 100%; }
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
    @media (max-width: 520px) {
      .row-2 { grid-template-columns: 1fr; gap: 0; }
    }
  `],
})
export class RegisterComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly customerApi = inject(CustomerApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly submitting = signal(false);
  readonly returnUrl = signal('/events');

  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
  });

  ngOnInit(): void {
    const returnParam = this.route.snapshot.queryParamMap.get('returnUrl');
    if (returnParam) {
      this.returnUrl.set(returnParam);
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.submitting.set(true);

    this.customerApi
      .create({
        firstName: raw.firstName.trim(),
        lastName: raw.lastName.trim(),
        email: raw.email.trim(),
        phone: raw.phone.trim() || null,
      })
      .subscribe({
        next: (created) => {
          this.submitting.set(false);
          this.auth.loginAsCustomer(created);
          this.toast.success('Account Created', `Signed in as ${created.firstName} ${created.lastName}.`);
          void this.router.navigateByUrl(this.returnUrl());
        },
        error: () => this.submitting.set(false),
      });
  }
}
