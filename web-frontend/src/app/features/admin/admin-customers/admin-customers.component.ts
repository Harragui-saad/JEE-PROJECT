import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CustomerResponse } from '../../../core/models/customer.model';
import { CustomerApiService } from '../../../core/services/customer-api.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-admin-customers',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePipe, ConfirmDialogComponent],
  template: `
    <div class="admin-grid">
      <section class="tf-card">
        <div class="card-head">
          <h2>{{ editing() ? 'Edit Customer #' + editing()!.id : 'Create Customer' }}</h2>
          @if (editing()) {
            <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="resetForm()">
              Cancel Edit
            </button>
          }
        </div>

        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="tf-form-group">
            <label for="cFirst">First Name</label>
            <input id="cFirst" type="text" formControlName="firstName" placeholder="Sara" />
          </div>

          <div class="tf-form-group">
            <label for="cLast">Last Name</label>
            <input id="cLast" type="text" formControlName="lastName" placeholder="Idrissi" />
          </div>

          <div class="tf-form-group">
            <label for="cEmail">Email</label>
            <input id="cEmail" type="email" formControlName="email" placeholder="sara@example.com" />
          </div>

          <div class="tf-form-group">
            <label for="cPhone">Phone (optional)</label>
            <input id="cPhone" type="tel" formControlName="phone" placeholder="+212600000000" />
          </div>

          <button type="submit" class="tf-btn tf-btn-primary full-width" [disabled]="saving() || form.invalid">
            {{ saving() ? 'Saving...' : editing() ? 'Update Customer' : 'Create Customer' }}
          </button>
        </form>
      </section>

      <section class="tf-card">
        <div class="card-head">
          <h2>Customers Directory ({{ customers().length }})</h2>
          <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="loadCustomers()">
            Refresh
          </button>
        </div>

        @if (loading()) {
          <p class="muted-center">Loading customers...</p>
        } @else if (customers().length === 0) {
          <p class="muted-center">No customers registered yet.</p>
        } @else {
          <div class="tf-table-wrap">
            <table class="tf-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (c of customers(); track c.id) {
                  <tr>
                    <td class="tf-mono">#{{ c.id }}</td>
                    <td><strong>{{ c.firstName }} {{ c.lastName }}</strong></td>
                    <td>{{ c.email }}</td>
                    <td>{{ c.phone || '—' }}</td>
                    <td>{{ c.createdAt | date:'short' }}</td>
                    <td>
                      <div class="action-row">
                        <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="startEdit(c)">
                          Edit
                        </button>
                        <button type="button" class="tf-btn tf-btn-danger tf-btn-sm" (click)="pendingDelete.set(c)">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      title="Delete Customer"
      [message]="'Delete customer #' + (pendingDelete()?.id ?? '') + ' (' + (pendingDelete()?.email ?? '') + ')?'"
      confirmLabel="Delete"
      (confirmed)="confirmDelete()"
      (cancelled)="pendingDelete.set(null)"
    />
  `,
  styles: [`
    .admin-grid {
      display: grid;
      grid-template-columns: minmax(290px, 1fr) 1.75fr;
      gap: 1.5rem;
      align-items: start;
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
      h2 { margin: 0; font-size: 1.15rem; }
    }
    .full-width { width: 100%; }
    .action-row {
      display: flex;
      gap: 0.4rem;
    }
    .muted-center {
      text-align: center;
      color: var(--tf-text-muted);
      padding: 1.5rem 0;
    }
    @media (max-width: 960px) {
      .admin-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class AdminCustomersComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly customerApi = inject(CustomerApiService);
  private readonly toast = inject(ToastService);

  readonly customers = signal<CustomerResponse[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly editing = signal<CustomerResponse | null>(null);
  readonly pendingDelete = signal<CustomerResponse | null>(null);

  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
  });

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.loading.set(true);
    this.customerApi.list().subscribe({
      next: (list) => {
        this.customers.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload = {
      firstName: raw.firstName.trim(),
      lastName: raw.lastName.trim(),
      email: raw.email.trim(),
      phone: raw.phone.trim() || null,
    };

    const editing = this.editing();
    this.saving.set(true);

    const req$ = editing
      ? this.customerApi.update(editing.id, payload)
      : this.customerApi.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.toast.success(
          editing ? 'Customer Updated' : 'Customer Created',
          `${saved.firstName} ${saved.lastName} (#${saved.id})`,
        );
        this.resetForm();
        this.loadCustomers();
      },
      error: () => this.saving.set(false),
    });
  }

  startEdit(c: CustomerResponse): void {
    this.editing.set(c);
    this.form.patchValue({
      firstName: c.firstName,
      lastName: c.lastName,
      email: c.email,
      phone: c.phone ?? '',
    });
  }

  resetForm(): void {
    this.editing.set(null);
    this.form.reset({ firstName: '', lastName: '', email: '', phone: '' });
  }

  confirmDelete(): void {
    const target = this.pendingDelete();
    if (!target) return;
    this.pendingDelete.set(null);

    this.customerApi.delete(target.id).subscribe({
      next: () => {
        this.customers.update((list) => list.filter((c) => c.id !== target.id));
        if (this.editing()?.id === target.id) {
          this.resetForm();
        }
        this.toast.info('Customer Deleted', `Removed customer #${target.id}.`);
      },
    });
  }
}
