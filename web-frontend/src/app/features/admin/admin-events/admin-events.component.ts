import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { EventRequest, EventResponse, EventStatus } from '../../../core/models/event.model';
import { BookingApiService } from '../../../core/services/booking-api.service';
import { EventApiService } from '../../../core/services/event-api.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-admin-events',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    CurrencyPipe,
    StatusBadgeComponent,
    ConfirmDialogComponent,
  ],
  template: `
    <div class="admin-grid">
      <section class="tf-card">
        <div class="card-head">
          <h2>{{ editingEvent() ? 'Edit Event #' + editingEvent()!.id : 'Create New Event (DRAFT)' }}</h2>
          @if (editingEvent()) {
            <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="resetForm()">
              Cancel Edit
            </button>
          }
        </div>

        @if (editingEvent(); as ev) {
          @if (ev.status === 'PUBLISHED') {
            <div class="tf-alert tf-alert-info">
              This event is <strong>PUBLISHED</strong>: capacity can be increased (&ge; {{ ev.capacity }}) but not lowered.
            </div>
          }
        }

        <form [formGroup]="form" (ngSubmit)="saveEvent()">
          <div class="tf-form-group">
            <label for="title">Title</label>
            <input id="title" type="text" formControlName="title" placeholder="Gnawa Festival" maxlength="150" />
            @if (form.controls.title.touched && form.controls.title.invalid) {
              <span class="tf-field-error">Title is required (max 150 chars).</span>
            }
          </div>

          <div class="tf-form-group">
            <label for="venue">Venue</label>
            <input id="venue" type="text" formControlName="venue" placeholder="Essaouira" />
            @if (form.controls.venue.touched && form.controls.venue.invalid) {
              <span class="tf-field-error">Venue is required.</span>
            }
          </div>

          <div class="tf-form-group">
            <label for="startsAtLocal">Starts At (local date &amp; time, must be future)</label>
            <input id="startsAtLocal" type="datetime-local" formControlName="startsAtLocal" />
            @if (form.controls.startsAtLocal.touched && form.controls.startsAtLocal.invalid) {
              <span class="tf-field-error">Start date/time is required.</span>
            }
          </div>

          <div class="row-2">
            <div class="tf-form-group">
              <label for="price">Price (MAD)</label>
              <input id="price" type="number" step="0.01" min="0" formControlName="price" />
              @if (form.controls.price.touched && form.controls.price.invalid) {
                <span class="tf-field-error">Price must be 0 or greater.</span>
              }
            </div>

            <div class="tf-form-group">
              <label for="capacity">Capacity</label>
              <input
                id="capacity"
                type="number"
                [min]="minCapacity()"
                formControlName="capacity"
              />
              @if (form.controls.capacity.touched && form.controls.capacity.invalid) {
                <span class="tf-field-error">Capacity must be at least {{ minCapacity() }}.</span>
              }
            </div>
          </div>

          <div class="tf-form-group">
            <label for="description">Description</label>
            <textarea id="description" rows="3" formControlName="description" maxlength="2000" placeholder="Event highlights..."></textarea>
          </div>

          <button type="submit" class="tf-btn tf-btn-primary full-width" [disabled]="saving()">
            {{ saving() ? 'Saving...' : editingEvent() ? 'Update Event' : 'Create Draft Event' }}
          </button>
        </form>
      </section>

      <section class="tf-card">
        <div class="card-head">
          <div>
            <h2>Events Registry</h2>
            <p class="sub-note">
              <span class="tf-mono">GET /api/events</span> returns PUBLISHED events; DRAFT &amp; CLOSED events
              are loaded via <span class="tf-mono">GET /api/events/&#123;id&#125;</span>.
            </p>
          </div>
          <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="refreshEvents()">
            Refresh
          </button>
        </div>

        <div class="toolbar">
          <div class="lookup-box">
            <input
              type="number"
              min="1"
              [ngModel]="lookupId()"
              (ngModelChange)="lookupId.set($event)"
              placeholder="Load draft/closed event by ID..."
            />
            <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="loadEventById()">
              Load ID
            </button>
          </div>

          <select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)">
            <option value="ALL">All Known Statuses</option>
            <option value="DRAFT">DRAFT</option>
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="CLOSED">CLOSED</option>
          </select>
        </div>

        @if (loading()) {
          <p class="muted-center">Loading events...</p>
        } @else if (filteredEvents().length === 0) {
          <p class="muted-center">No events loaded yet. Create a draft event on the left or load an ID above.</p>
        } @else {
          <div class="tf-table-wrap">
            <table class="tf-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Event</th>
                  <th>Starts</th>
                  <th>Price / Cap</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (ev of filteredEvents(); track ev.id) {
                  <tr>
                    <td class="tf-mono">#{{ ev.id }}</td>
                    <td>
                      <a [routerLink]="['/events', ev.id]" class="title-link">{{ ev.title }}</a>
                      <span class="venue-sub">{{ ev.venue }}</span>
                    </td>
                    <td>{{ ev.startsAt | date:'short' }}</td>
                    <td>
                      {{ ev.price | currency:'MAD ':'symbol':'1.2-2' }}
                      <span class="venue-sub">{{ ev.capacity }} seats</span>
                    </td>
                    <td><app-status-badge [status]="ev.status" /></td>
                    <td>
                      <div class="action-row">
                        @if (ev.status !== 'CLOSED') {
                          <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="startEdit(ev)">
                            Edit
                          </button>
                        }
                        @if (ev.status === 'DRAFT') {
                          <button type="button" class="tf-btn tf-btn-success tf-btn-sm" (click)="publishEvent(ev)">
                            Publish
                          </button>
                        }
                        @if (ev.status === 'PUBLISHED') {
                          <button type="button" class="tf-btn tf-btn-danger tf-btn-sm" (click)="pendingClose.set(ev)">
                            Close
                          </button>
                        }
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
      [open]="pendingClose() !== null"
      title="Close Event"
      [message]="'Close event #' + (pendingClose()?.id ?? '') + ' (' + (pendingClose()?.title ?? '') + ')? A closed event cannot be modified or reopened.'"
      confirmLabel="Close Event"
      (confirmed)="confirmClose()"
      (cancelled)="pendingClose.set(null)"
    />
  `,
  styles: [`
    .admin-grid {
      display: grid;
      grid-template-columns: minmax(310px, 1fr) 1.65fr;
      gap: 1.5rem;
      align-items: start;
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.75rem;
      margin-bottom: 1rem;
      h2 { margin: 0; font-size: 1.15rem; }
    }
    .sub-note {
      margin: 0.25rem 0 0;
      color: var(--tf-text-muted);
      font-size: 0.8rem;
    }
    .row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.8rem;
    }
    .full-width { width: 100%; }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      justify-content: space-between;
      margin-bottom: 1rem;

      select {
        padding: 0.45rem 0.7rem;
        border: 1px solid var(--tf-border);
        border-radius: var(--tf-radius-sm);
        background: var(--tf-surface);
      }
    }
    .lookup-box {
      display: flex;
      gap: 0.45rem;
      flex: 1 1 240px;

      input {
        flex: 1;
        padding: 0.45rem 0.7rem;
        border: 1px solid var(--tf-border);
        border-radius: var(--tf-radius-sm);
      }
    }
    .title-link {
      color: var(--tf-primary);
      font-weight: 600;
      display: block;
      &:hover { text-decoration: underline; }
    }
    .venue-sub {
      display: block;
      font-size: 0.78rem;
      color: var(--tf-text-muted);
    }
    .action-row {
      display: flex;
      gap: 0.35rem;
      flex-wrap: wrap;
    }
    .muted-center {
      text-align: center;
      color: var(--tf-text-muted);
      padding: 1.5rem 0;
    }
    @media (max-width: 980px) {
      .admin-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class AdminEventsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly eventApi = inject(EventApiService);
  private readonly bookingApi = inject(BookingApiService);
  private readonly toast = inject(ToastService);

  readonly events = signal<EventResponse[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly editingEvent = signal<EventResponse | null>(null);
  readonly pendingClose = signal<EventResponse | null>(null);
  readonly lookupId = signal<number | null>(null);
  readonly statusFilter = signal<'ALL' | EventStatus>('ALL');

  readonly minCapacity = computed(() => {
    const editing = this.editingEvent();
    return editing && editing.status === 'PUBLISHED' ? editing.capacity : 1;
  });

  readonly filteredEvents = computed(() => {
    const filter = this.statusFilter();
    const list = this.events();
    return filter === 'ALL' ? list : list.filter((e) => e.status === filter);
  });

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    venue: ['', [Validators.required]],
    startsAtLocal: [this.defaultFutureLocalInput(), [Validators.required]],
    price: [150, [Validators.required, Validators.min(0)]],
    capacity: [100, [Validators.required, Validators.min(1)]],
    description: ['', [Validators.maxLength(2000)]],
  });

  ngOnInit(): void {
    this.refreshEvents();
  }

  refreshEvents(): void {
    this.loading.set(true);
    forkJoin({
      published: this.eventApi.listPublished(undefined, true).pipe(catchError(() => of([] as EventResponse[]))),
      bookings: this.bookingApi.list(undefined, true).pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ published, bookings }) => {
        const byId = new Map<number, EventResponse>();
        published.forEach((e) => byId.set(e.id, e));

        const extraIds = new Set<number>(this.eventApi.getKnownEventIds());
        bookings.forEach((b) => extraIds.add(b.eventId));
        const missingIds = [...extraIds].filter((id) => !byId.has(id));

        if (missingIds.length === 0) {
          this.events.set([...byId.values()].sort((a, b) => b.id - a.id));
          this.loading.set(false);
          return;
        }

        forkJoin(
          missingIds.map((id) =>
            this.eventApi.get(id, true).pipe(
              catchError(() => {
                this.eventApi.forgetEventId(id);
                return of(null);
              }),
            ),
          ),
        ).subscribe({
          next: (extraEvents) => {
            for (const ev of extraEvents) {
              if (ev) byId.set(ev.id, ev);
            }
            this.events.set([...byId.values()].sort((a, b) => b.id - a.id));
            this.loading.set(false);
          },
        });
      },
    });
  }

  loadEventById(): void {
    const id = Number(this.lookupId());
    if (!id || id < 1) return;

    this.eventApi.get(id).subscribe({
      next: (ev) => {
        this.upsertLocalEvent(ev);
        this.lookupId.set(null);
        this.toast.success('Event Loaded', `#${ev.id} (${ev.title}) — ${ev.status}`);
      },
    });
  }

  saveEvent(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const startsDate = new Date(raw.startsAtLocal);
    if (Number.isNaN(startsDate.getTime()) || startsDate.getTime() <= Date.now()) {
      this.toast.warning('Invalid Date', 'Event start date/time must be in the future.');
      return;
    }

    const payload: EventRequest = {
      title: raw.title.trim(),
      venue: raw.venue.trim(),
      startsAt: startsDate.toISOString(),
      price: Number(raw.price),
      capacity: Number(raw.capacity),
      description: raw.description.trim() || null,
    };

    const editing = this.editingEvent();
    this.saving.set(true);

    const request$ = editing
      ? this.eventApi.update(editing.id, payload)
      : this.eventApi.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.upsertLocalEvent(saved);
        this.resetForm();
        this.toast.success(
          editing ? 'Event Updated' : 'Draft Event Created',
          `#${saved.id} ${saved.title} (${saved.status})`,
        );
      },
      error: () => this.saving.set(false),
    });
  }

  startEdit(ev: EventResponse): void {
    this.editingEvent.set(ev);
    this.form.patchValue({
      title: ev.title,
      venue: ev.venue,
      startsAtLocal: this.toLocalDateTimeInput(ev.startsAt),
      price: ev.price,
      capacity: ev.capacity,
      description: ev.description ?? '',
    });
  }

  resetForm(): void {
    this.editingEvent.set(null);
    this.form.reset({
      title: '',
      venue: '',
      startsAtLocal: this.defaultFutureLocalInput(),
      price: 150,
      capacity: 100,
      description: '',
    });
  }

  publishEvent(ev: EventResponse): void {
    this.eventApi.publish(ev.id).subscribe({
      next: (updated) => {
        this.upsertLocalEvent(updated);
        this.toast.success('Event Published', `#${updated.id} "${updated.title}" is now visible in the public catalog.`);
      },
    });
  }

  confirmClose(): void {
    const target = this.pendingClose();
    if (!target) return;
    this.pendingClose.set(null);

    this.eventApi.close(target.id).subscribe({
      next: (updated) => {
        this.upsertLocalEvent(updated);
        if (this.editingEvent()?.id === updated.id) {
          this.resetForm();
        }
        this.toast.info('Event Closed', `#${updated.id} "${updated.title}" is now CLOSED.`);
      },
    });
  }

  private upsertLocalEvent(ev: EventResponse): void {
    this.events.update((list) => {
      const rest = list.filter((item) => item.id !== ev.id);
      return [ev, ...rest].sort((a, b) => b.id - a.id);
    });
  }

  private defaultFutureLocalInput(): string {
    const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    return this.toLocalDateTimeInput(d.toISOString());
  }

  private toLocalDateTimeInput(iso: string): string {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}
