import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BookingResponse, BookingStatus } from '../../../core/models/booking.model';
import { AuthService } from '../../../core/services/auth.service';
import { BookingApiService } from '../../../core/services/booking-api.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-my-bookings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    DatePipe,
    CurrencyPipe,
    StatusBadgeComponent,
    EmptyStateComponent,
    ConfirmDialogComponent,
  ],
  template: `
    <div class="tf-page-header">
      <div>
        <h1>{{ auth.isAdmin() ? 'All Bookings' : 'My Bookings' }}</h1>
        <p>
          {{
            auth.isAdmin()
              ? 'Viewing reservations across all customers from booking-service.'
              : 'Your seat reservations and cancellation history.'
          }}
        </p>
      </div>

      <div class="header-actions">
        <button type="button" class="tf-btn tf-btn-secondary" (click)="loadBookings()">Refresh</button>
        <a routerLink="/events" class="tf-btn tf-btn-primary">Browse Events</a>
      </div>
    </div>

    <div class="tf-card filter-row">
      <div class="filter-item">
        <label for="statusFilter">Filter by status</label>
        <select
          id="statusFilter"
          [ngModel]="statusFilter()"
          (ngModelChange)="statusFilter.set($event)"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
      </div>

      @if (auth.isAdmin()) {
        <div class="filter-item">
          <label for="customerFilter">Filter by Customer ID</label>
          <div class="inline-search">
            <input
              id="customerFilter"
              type="number"
              min="1"
              [ngModel]="adminCustomerIdFilter()"
              (ngModelChange)="adminCustomerIdFilter.set($event)"
              placeholder="All customers"
            />
            <button type="button" class="tf-btn tf-btn-secondary" (click)="loadBookings()">Query</button>
          </div>
        </div>
      }

      <div class="filter-item">
        <label for="lookupId">Inspect Booking by ID</label>
        <div class="inline-search">
          <input
            id="lookupId"
            type="number"
            min="1"
            [ngModel]="lookupId()"
            (ngModelChange)="lookupId.set($event)"
            placeholder="e.g. 1"
          />
          <button type="button" class="tf-btn tf-btn-secondary" (click)="lookupSingleBooking()">Find</button>
        </div>
      </div>
    </div>

    @if (loading()) {
      <div class="tf-card loading-box">Loading bookings...</div>
    } @else if (filteredBookings().length === 0) {
      <app-empty-state
        icon="🎟️"
        title="No bookings found"
        message="Reserve seats on any published event to see your bookings here."
      >
        <a routerLink="/events" class="tf-btn tf-btn-primary">Explore Events</a>
      </app-empty-state>
    } @else {
      <div class="tf-card tf-table-wrap">
        <table class="tf-table">
          <thead>
            <tr>
              <th>Booking</th>
              <th>Event</th>
              @if (auth.isAdmin()) {
                <th>Customer</th>
              }
              <th>Seats</th>
              <th>Unit Price</th>
              <th>Total</th>
              <th>Status</th>
              <th>Created</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (b of filteredBookings(); track b.id) {
              <tr>
                <td class="tf-mono">#{{ b.id }}</td>
                <td>
                  <a [routerLink]="['/events', b.eventId]" class="event-link">{{ b.eventTitle }}</a>
                  <span class="sub-id tf-mono">Event #{{ b.eventId }}</span>
                </td>
                @if (auth.isAdmin()) {
                  <td class="tf-mono">#{{ b.customerId }}</td>
                }
                <td><strong>{{ b.quantity }}</strong></td>
                <td>{{ b.unitPrice | currency:'MAD ':'symbol':'1.2-2' }}</td>
                <td><strong>{{ b.totalPrice | currency:'MAD ':'symbol':'1.2-2' }}</strong></td>
                <td><app-status-badge [status]="b.status" /></td>
                <td>{{ b.createdAt | date:'short' }}</td>
                <td>
                  @if (b.status !== 'CANCELLED') {
                    <button
                      type="button"
                      class="tf-btn tf-btn-danger tf-btn-sm"
                      [disabled]="cancellingId() === b.id"
                      (click)="pendingCancel.set(b)"
                    >
                      {{ cancellingId() === b.id ? 'Cancelling...' : 'Cancel' }}
                    </button>
                  } @else {
                    <span class="released-note">Seats released</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }

    <app-confirm-dialog
      [open]="pendingCancel() !== null"
      title="Cancel Booking"
      [message]="'Cancel booking #' + (pendingCancel()?.id ?? '') + ' for ' + (pendingCancel()?.eventTitle ?? '') + ' and release ' + (pendingCancel()?.quantity ?? 0) + ' seat(s)?'"
      confirmLabel="Cancel Booking"
      (confirmed)="confirmCancel()"
      (cancelled)="pendingCancel.set(null)"
    />
  `,
  styles: [`
    .header-actions {
      display: flex;
      gap: 0.6rem;
    }
    .filter-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .filter-item {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;

      label {
        font-size: 0.8rem;
        font-weight: 600;
        color: var(--tf-text-muted);
      }

      input, select {
        padding: 0.5rem 0.72rem;
        border: 1px solid var(--tf-border);
        border-radius: var(--tf-radius-sm);
        background: var(--tf-surface);
        width: 100%;
      }
    }
    .inline-search {
      display: flex;
      gap: 0.45rem;
    }
    .loading-box {
      text-align: center;
      padding: 2.5rem;
      color: var(--tf-text-muted);
    }
    .event-link {
      color: var(--tf-primary);
      font-weight: 600;
      display: block;
      &:hover { text-decoration: underline; }
    }
    .sub-id {
      color: var(--tf-text-muted);
      font-size: 0.76rem;
    }
    .released-note {
      color: var(--tf-text-muted);
      font-size: 0.8rem;
    }
  `],
})
export class MyBookingsComponent implements OnInit {
  private readonly bookingApi = inject(BookingApiService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly bookings = signal<BookingResponse[]>([]);
  readonly loading = signal(true);
  readonly statusFilter = signal<'ALL' | BookingStatus>('ALL');
  readonly adminCustomerIdFilter = signal<number | null>(null);
  readonly lookupId = signal<number | null>(null);
  readonly cancellingId = signal<number | null>(null);
  readonly pendingCancel = signal<BookingResponse | null>(null);

  readonly filteredBookings = computed(() => {
    const status = this.statusFilter();
    const list = this.bookings();
    return status === 'ALL' ? list : list.filter((b) => b.status === status);
  });

  ngOnInit(): void {
    this.loadBookings();
  }

  loadBookings(): void {
    this.loading.set(true);
    const customerId = this.auth.isAdmin()
      ? (this.adminCustomerIdFilter() ?? undefined)
      : (this.auth.customerId() ?? undefined);

    this.bookingApi.list(customerId).subscribe({
      next: (list) => {
        this.bookings.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  lookupSingleBooking(): void {
    const id = Number(this.lookupId());
    if (!id || id < 1) return;

    this.bookingApi.get(id).subscribe({
      next: (booking) => {
        this.toast.info(
          `Booking #${booking.id}`,
          `${booking.eventTitle} · ${booking.quantity} seat(s) · ${booking.status}`,
        );
      },
    });
  }

  confirmCancel(): void {
    const target = this.pendingCancel();
    if (!target) return;
    this.pendingCancel.set(null);
    this.cancellingId.set(target.id);

    this.bookingApi.cancel(target.id).subscribe({
      next: (updated) => {
        this.cancellingId.set(null);
        this.bookings.update((list) => list.map((b) => (b.id === updated.id ? updated : b)));
        this.toast.success('Booking Cancelled', `Booking #${updated.id} cancelled and ${updated.quantity} seat(s) released.`);
      },
      error: () => this.cancellingId.set(null),
    });
  }
}
