import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BookingResponse } from '../../../core/models/booking.model';
import { EventResponse } from '../../../core/models/event.model';
import { AuthService } from '../../../core/services/auth.service';
import { BookingApiService } from '../../../core/services/booking-api.service';
import { EventApiService } from '../../../core/services/event-api.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-event-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DatePipe, CurrencyPipe, EmptyStateComponent, StatusBadgeComponent],
  template: `
    <div class="tf-page-header">
      <div>
        <h1>Events Catalog</h1>
        <p>Browse live published events served via <span class="tf-mono">/event-service/api/events</span></p>
      </div>

      @if (auth.isOrganizer()) {
        <a routerLink="/admin/events" class="tf-btn tf-btn-primary">+ Manage Events</a>
      }
    </div>

    <div class="tf-card filters-bar">
      <div class="filter-field">
        <label for="search">Search title or description</label>
        <input
          id="search"
          type="text"
          [ngModel]="searchText()"
          (ngModelChange)="searchText.set($event)"
          placeholder="e.g. Jazz, Festival, Conference..."
        />
      </div>

      <div class="filter-field">
        <label for="venue">Filter by venue (server query <span class="tf-mono">?venue=</span>)</label>
        <div class="venue-row">
          <input
            id="venue"
            type="text"
            [ngModel]="venueFilter()"
            (ngModelChange)="venueFilter.set($event)"
            (keyup.enter)="loadEvents()"
            placeholder="e.g. Casablanca"
          />
          <button type="button" class="tf-btn tf-btn-secondary" (click)="loadEvents()">Apply</button>
          @if (venueFilter() || searchText()) {
            <button type="button" class="tf-btn tf-btn-secondary" (click)="clearFilters()">Reset</button>
          }
        </div>
      </div>
    </div>

    @if (loading()) {
      <div class="tf-card loading-box">Loading published events...</div>
    } @else if (loadError()) {
      <div class="tf-alert tf-alert-danger">
        {{ loadError() }}
        <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm retry-btn" (click)="loadEvents()">Retry</button>
      </div>
    } @else if (filteredEvents().length === 0) {
      <app-empty-state
        icon="🎭"
        title="No published events found"
        message="Only PUBLISHED events appear in the public catalog. Draft events must be published by an Organizer first."
      >
        @if (venueFilter() || searchText()) {
          <button type="button" class="tf-btn tf-btn-secondary" (click)="clearFilters()">Clear Filters</button>
        }
        @if (auth.isOrganizer()) {
          <a routerLink="/admin/events" class="tf-btn tf-btn-primary">Create & Publish Event</a>
        } @else if (!auth.isAuthenticated()) {
          <a routerLink="/login" class="tf-btn tf-btn-primary">Sign In as Organizer</a>
        }
      </app-empty-state>
    } @else {
      <div class="events-grid">
        @for (event of filteredEvents(); track event.id) {
          <article class="tf-card event-card">
            <div class="card-top">
              <app-status-badge [status]="event.status" />
              <span class="price-tag">{{ event.price | currency:'MAD ':'symbol':'1.2-2' }}</span>
            </div>

            <h2>{{ event.title }}</h2>
            <p class="venue">📍 {{ event.venue }}</p>
            <p class="date">🗓️ {{ event.startsAt | date:'EEE, MMM d, y · HH:mm' }}</p>

            @if (event.description) {
              <p class="description">{{ event.description }}</p>
            }

            <div class="seat-meter">
              <div class="seat-label">
                <span>Availability</span>
                <strong>{{ remainingSeats(event) }} / {{ event.capacity }} seats left</strong>
              </div>
              <div class="bar-track">
                <div
                  class="bar-fill"
                  [style.width.%]="occupancyPercent(event)"
                  [class.sold-out]="remainingSeats(event) === 0"
                ></div>
              </div>
            </div>

            <div class="card-actions">
              <a [routerLink]="['/events', event.id]" class="tf-btn tf-btn-primary full-width">
                {{ remainingSeats(event) === 0 ? 'View Details (Sold Out)' : 'View Details & Book' }}
              </a>
            </div>
          </article>
        }
      </div>
    }
  `,
  styles: [`
    .filters-bar {
      display: grid;
      grid-template-columns: 1fr 1.25fr;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .filter-field {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;

      label {
        font-size: 0.82rem;
        font-weight: 600;
        color: var(--tf-text-muted);
      }

      input {
        padding: 0.55rem 0.78rem;
        border: 1px solid var(--tf-border);
        border-radius: var(--tf-radius-sm);
        background: var(--tf-surface);
        width: 100%;

        &:focus {
          outline: none;
          border-color: var(--tf-primary);
        }
      }
    }
    .venue-row {
      display: flex;
      gap: 0.5rem;
    }
    .loading-box {
      text-align: center;
      padding: 2.5rem;
      color: var(--tf-text-muted);
    }
    .retry-btn { margin-left: 0.75rem; }
    .events-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
      gap: 1.25rem;
    }
    .event-card {
      display: flex;
      flex-direction: column;
      transition: transform 0.15s ease, box-shadow 0.15s ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: var(--tf-shadow-lg);
      }

      h2 {
        margin: 0.75rem 0 0.4rem;
        font-size: 1.2rem;
        font-weight: 700;
      }
    }
    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
    }
    .price-tag {
      font-weight: 800;
      color: var(--tf-primary);
      font-size: 1rem;
    }
    .venue, .date {
      margin: 0.15rem 0;
      font-size: 0.88rem;
      color: var(--tf-text-muted);
    }
    .description {
      margin: 0.65rem 0 0.85rem;
      font-size: 0.88rem;
      color: var(--tf-text);
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .seat-meter {
      margin-top: auto;
      padding-top: 0.75rem;
    }
    .seat-label {
      display: flex;
      justify-content: space-between;
      font-size: 0.8rem;
      color: var(--tf-text-muted);
      margin-bottom: 0.35rem;
    }
    .bar-track {
      height: 7px;
      border-radius: 999px;
      background: #e2e8f0;
      overflow: hidden;
    }
    .bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #4f46e5, #06b6d4);
      border-radius: 999px;
      transition: width 0.25s ease;

      &.sold-out { background: var(--tf-danger); }
    }
    .card-actions {
      margin-top: 1rem;
    }
    .full-width { width: 100%; }

    @media (max-width: 760px) {
      .filters-bar { grid-template-columns: 1fr; }
    }
  `],
})
export class EventCatalogComponent implements OnInit {
  private readonly eventApi = inject(EventApiService);
  private readonly bookingApi = inject(BookingApiService);
  readonly auth = inject(AuthService);

  readonly events = signal<EventResponse[]>([]);
  readonly bookings = signal<BookingResponse[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly venueFilter = signal('');
  readonly searchText = signal('');

  readonly heldByEvent = computed(() => {
    const map = new Map<number, number>();
    for (const b of this.bookings()) {
      if (b.status !== 'CANCELLED') {
        map.set(b.eventId, (map.get(b.eventId) ?? 0) + b.quantity);
      }
    }
    return map;
  });

  readonly filteredEvents = computed(() => {
    const term = this.searchText().trim().toLowerCase();
    if (!term) return this.events();
    return this.events().filter(
      (e) =>
        e.title.toLowerCase().includes(term) ||
        (e.description ?? '').toLowerCase().includes(term) ||
        e.venue.toLowerCase().includes(term),
    );
  });

  ngOnInit(): void {
    this.loadEvents();
  }

  loadEvents(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.eventApi.listPublished(this.venueFilter(), true).subscribe({
      next: (list) => {
        this.events.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set('Could not load events from event-service through the API Gateway.');
      },
    });

    // Silently query booking-service so we can display live seat counts; degrades gracefully if unavailable
    this.bookingApi.list(undefined, true).subscribe({
      next: (list) => this.bookings.set(list),
      error: () => this.bookings.set([]),
    });
  }

  clearFilters(): void {
    this.venueFilter.set('');
    this.searchText.set('');
    this.loadEvents();
  }

  remainingSeats(event: EventResponse): number {
    const held = this.heldByEvent().get(event.id) ?? 0;
    return Math.max(0, event.capacity - held);
  }

  occupancyPercent(event: EventResponse): number {
    if (event.capacity <= 0) return 0;
    const held = this.heldByEvent().get(event.id) ?? 0;
    return Math.min(100, Math.round((held / event.capacity) * 100));
  }
}
