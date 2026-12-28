import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, Input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BookingResponse } from '../../../core/models/booking.model';
import { CustomerResponse } from '../../../core/models/customer.model';
import { EventResponse } from '../../../core/models/event.model';
import { AuthService } from '../../../core/services/auth.service';
import { BookingApiService } from '../../../core/services/booking-api.service';
import { CustomerApiService } from '../../../core/services/customer-api.service';
import { EventApiService } from '../../../core/services/event-api.service';
import { ToastService } from '../../../core/services/toast.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, DatePipe, CurrencyPipe, StatusBadgeComponent],
  template: `
    <div class="breadcrumb">
      <a routerLink="/events">← Back to Events Catalog</a>
    </div>

    @if (loading()) {
      <div class="tf-card loading-box">Loading event details...</div>
    } @else if (!event()) {
      <div class="tf-alert tf-alert-danger">
        Event #{{ id }} was not found.
        <a routerLink="/events" class="tf-btn tf-btn-secondary tf-btn-sm">Return to Catalog</a>
      </div>
    } @else {
      @let ev = event()!;
      <div class="detail-grid">
        <section class="tf-card detail-main">
          <div class="meta-top">
            <app-status-badge [status]="ev.status" />
            <span class="tf-mono">Event #{{ ev.id }}</span>
          </div>

          <h1>{{ ev.title }}</h1>

          <div class="info-strip">
            <div>
              <span class="label">Venue</span>
              <strong>{{ ev.venue }}</strong>
            </div>
            <div>
              <span class="label">Starts At</span>
              <strong>{{ ev.startsAt | date:'EEE, MMM d, y · HH:mm' }}</strong>
            </div>
            <div>
              <span class="label">Ticket Price</span>
              <strong>{{ ev.price | currency:'MAD ':'symbol':'1.2-2' }}</strong>
            </div>
            <div>
              <span class="label">Seats Remaining</span>
              <strong>{{ remainingSeats() }} / {{ ev.capacity }}</strong>
            </div>
          </div>

          <div class="desc-section">
            <h3>About this event</h3>
            <p>{{ ev.description || 'No description provided by the organizer.' }}</p>
          </div>

          <div class="audit-line tf-mono">
            Created {{ ev.createdAt | date:'medium' }}
          </div>
        </section>

        <aside class="tf-card booking-panel">
          <h2>Reserve Seats</h2>

          @if (ev.status !== 'PUBLISHED') {
            <div class="tf-alert tf-alert-warning">
              This event is currently <strong>{{ ev.status }}</strong> and is not open for booking.
            </div>
          } @else if (isStarted()) {
            <div class="tf-alert tf-alert-warning">
              This event has already started and can no longer be booked.
            </div>
          } @else if (remainingSeats() === 0) {
            <div class="tf-alert tf-alert-danger">
              Sold out! All {{ ev.capacity }} seats are currently held.
            </div>
          } @else if (!auth.isAuthenticated()) {
            <p class="muted">
              Sign in as a Customer (or register a new account) to reserve seats through
              <span class="tf-mono">booking-service</span>.
            </p>
            <div class="auth-cta">
              <a
                routerLink="/login"
                [queryParams]="{ returnUrl: '/events/' + ev.id }"
                class="tf-btn tf-btn-primary full-width"
              >
                Sign In to Book
              </a>
              <a
                routerLink="/register"
                [queryParams]="{ returnUrl: '/events/' + ev.id }"
                class="tf-btn tf-btn-secondary full-width"
              >
                Create Customer Account
              </a>
            </div>
          } @else {
            <form [formGroup]="bookingForm" (ngSubmit)="submitBooking()">
              @if (auth.isOrganizer()) {
                <div class="tf-form-group">
                  <label for="customerId">Book for Customer</label>
                  @if (customers().length > 0) {
                    <select id="customerId" formControlName="customerId">
                      @for (c of customers(); track c.id) {
                        <option [ngValue]="c.id">#{{ c.id }} — {{ c.firstName }} {{ c.lastName }} ({{ c.email }})</option>
                      }
                    </select>
                  } @else {
                    <input id="customerId" type="number" min="1" formControlName="customerId" placeholder="Customer ID" />
                  }
                </div>
              } @else {
                <div class="customer-summary">
                  <span>Booking as</span>
                  <strong>{{ auth.session()?.displayName }} (#{{ auth.customerId() }})</strong>
                </div>
              }

              <div class="tf-form-group">
                <label for="quantity">Number of Seats (1 – {{ maxSelectable() }})</label>
                <input
                  id="quantity"
                  type="number"
                  min="1"
                  [max]="maxSelectable()"
                  formControlName="quantity"
                />
                @if (bookingForm.controls.quantity.touched && bookingForm.controls.quantity.invalid) {
                  <span class="tf-field-error">Choose between 1 and {{ maxSelectable() }} seats (backend limit is 10 per booking).</span>
                }
              </div>

              <div class="price-breakdown">
                <div class="line">
                  <span>{{ bookingForm.controls.quantity.value }} × {{ ev.price | currency:'MAD ':'symbol':'1.2-2' }}</span>
                  <strong>{{ totalEstimate() | currency:'MAD ':'symbol':'1.2-2' }}</strong>
                </div>
                <p class="note">
                  Bookings start in <strong>PENDING</strong> status and atomically reserve seats in
                  <span class="tf-mono">seat_inventory</span>.
                </p>
              </div>

              <button
                type="submit"
                class="tf-btn tf-btn-primary full-width"
                [disabled]="submitting() || bookingForm.invalid"
              >
                {{ submitting() ? 'Reserving seats...' : 'Confirm Reservation' }}
              </button>
            </form>
          }

          @if (createdBooking(); as booking) {
            <div class="booking-success">
              <div class="success-head">
                <strong>Booking #{{ booking.id }} Created!</strong>
                <app-status-badge [status]="booking.status" />
              </div>
              <p>
                {{ booking.quantity }} seat(s) reserved for <strong>{{ booking.totalPrice | currency:'MAD ':'symbol':'1.2-2' }}</strong>.
              </p>
              <a routerLink="/my-bookings" class="tf-btn tf-btn-success tf-btn-sm">
                View in My Bookings →
              </a>
            </div>
          }
        </aside>
      </div>
    }
  `,
  styles: [`
    .breadcrumb {
      margin-bottom: 1rem;
      a {
        color: var(--tf-primary);
        font-weight: 600;
        font-size: 0.9rem;
        &:hover { text-decoration: underline; }
      }
    }
    .loading-box {
      padding: 2.5rem;
      text-align: center;
      color: var(--tf-text-muted);
    }
    .detail-grid {
      display: grid;
      grid-template-columns: 1.55fr 1fr;
      gap: 1.5rem;
      align-items: start;
    }
    .meta-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
    }
    h1 {
      margin: 0 0 1.25rem;
      font-size: 1.85rem;
      letter-spacing: -0.02em;
    }
    .info-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 0.85rem;
      padding: 1rem;
      background: var(--tf-surface-muted);
      border: 1px solid var(--tf-border);
      border-radius: var(--tf-radius-sm);
      margin-bottom: 1.5rem;

      .label {
        display: block;
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--tf-text-muted);
        margin-bottom: 0.2rem;
      }
      strong { font-size: 0.95rem; }
    }
    .desc-section {
      h3 { margin: 0 0 0.5rem; font-size: 1rem; }
      p { margin: 0; color: var(--tf-text-muted); white-space: pre-line; }
    }
    .audit-line {
      margin-top: 1.5rem;
      padding-top: 0.85rem;
      border-top: 1px solid var(--tf-border);
      color: var(--tf-text-muted);
    }
    .booking-panel {
      h2 { margin: 0 0 1rem; font-size: 1.25rem; }
    }
    .muted {
      color: var(--tf-text-muted);
      font-size: 0.9rem;
      margin-bottom: 1rem;
    }
    .auth-cta {
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }
    .customer-summary {
      display: flex;
      justify-content: space-between;
      padding: 0.65rem 0.85rem;
      background: var(--tf-primary-soft);
      border-radius: var(--tf-radius-sm);
      margin-bottom: 1rem;
      font-size: 0.86rem;
    }
    .price-breakdown {
      padding: 0.85rem;
      border-radius: var(--tf-radius-sm);
      background: var(--tf-surface-muted);
      border: 1px solid var(--tf-border);
      margin-bottom: 1rem;

      .line {
        display: flex;
        justify-content: space-between;
        font-size: 0.95rem;
      }
      .note {
        margin: 0.45rem 0 0;
        font-size: 0.78rem;
        color: var(--tf-text-muted);
      }
    }
    .full-width { width: 100%; }
    .booking-success {
      margin-top: 1.1rem;
      padding: 0.95rem;
      border-radius: var(--tf-radius-sm);
      background: var(--tf-success-soft);
      border: 1px solid #a7f3d0;

      .success-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 0.4rem;
      }
      p { margin: 0 0 0.65rem; font-size: 0.88rem; }
    }

    @media (max-width: 860px) {
      .detail-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class EventDetailComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly eventApi = inject(EventApiService);
  private readonly bookingApi = inject(BookingApiService);
  private readonly customerApi = inject(CustomerApiService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  @Input() id!: string;

  readonly event = signal<EventResponse | null>(null);
  readonly eventBookings = signal<BookingResponse[]>([]);
  readonly customers = signal<CustomerResponse[]>([]);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly createdBooking = signal<BookingResponse | null>(null);

  readonly bookingForm = this.fb.nonNullable.group({
    customerId: [1, [Validators.required, Validators.min(1)]],
    quantity: [1, [Validators.required, Validators.min(1), Validators.max(10)]],
  });

  readonly remainingSeats = computed(() => {
    const ev = this.event();
    if (!ev) return 0;
    const held = this.eventBookings()
      .filter((b) => b.eventId === ev.id && b.status !== 'CANCELLED')
      .reduce((sum, b) => sum + b.quantity, 0);
    return Math.max(0, ev.capacity - held);
  });

  readonly maxSelectable = computed(() => Math.min(10, Math.max(1, this.remainingSeats())));

  readonly isStarted = computed(() => {
    const ev = this.event();
    if (!ev) return false;
    return new Date(ev.startsAt).getTime() <= Date.now();
  });

  readonly totalEstimate = computed(() => {
    const ev = this.event();
    if (!ev) return 0;
    const qty = Number(this.bookingForm.controls.quantity.value) || 0;
    return ev.price * qty;
  });

  ngOnInit(): void {
    const customerId = this.auth.customerId();
    if (customerId !== null) {
      this.bookingForm.patchValue({ customerId });
    } else if (this.auth.isOrganizer()) {
      this.customerApi.list(true).subscribe({
        next: (list) => {
          this.customers.set(list);
          if (list.length > 0) {
            this.bookingForm.patchValue({ customerId: list[0].id });
          }
        },
      });
    }

    this.loadEvent();
  }

  private loadEvent(): void {
    const numericId = Number(this.id);
    if (!numericId || Number.isNaN(numericId)) {
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.eventApi.get(numericId, true).subscribe({
      next: (ev) => {
        this.event.set(ev);
        this.loading.set(false);
        this.refreshSeatCount();
      },
      error: () => {
        this.event.set(null);
        this.loading.set(false);
      },
    });
  }

  private refreshSeatCount(): void {
    this.bookingApi.list(undefined, true).subscribe({
      next: (list) => this.eventBookings.set(list),
      error: () => this.eventBookings.set([]),
    });
  }

  submitBooking(): void {
    const ev = this.event();
    if (!ev) return;

    const customerId = this.auth.isCustomer()
      ? (this.auth.customerId() ?? 0)
      : Number(this.bookingForm.controls.customerId.value);
    const quantity = Number(this.bookingForm.controls.quantity.value);

    if (customerId < 1 || quantity < 1 || quantity > 10) {
      this.bookingForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.bookingApi
      .create({
        eventId: ev.id,
        customerId,
        quantity,
      })
      .subscribe({
        next: (booking) => {
          this.submitting.set(false);
          this.createdBooking.set(booking);
          this.toast.success('Seats Reserved', `Booking #${booking.id} is ${booking.status}.`);
          this.refreshSeatCount();
        },
        error: () => this.submitting.set(false),
      });
  }
}
