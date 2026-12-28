import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="badge" [ngClass]="variantClass()">{{ label() }}</span>
  `,
  styles: [`
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      padding: 0.22rem 0.6rem;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      white-space: nowrap;
    }
    .badge-success { background: var(--tf-success-soft); color: #065f46; }
    .badge-warning { background: var(--tf-warning-soft); color: #92400e; }
    .badge-danger  { background: var(--tf-danger-soft);  color: #991b1b; }
    .badge-info    { background: var(--tf-info-soft);    color: #075985; }
    .badge-primary { background: var(--tf-primary-soft); color: #3730a3; }
    .badge-neutral { background: #f1f5f9; color: #475569; }
  `],
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly customLabel = input<string | null>(null);

  readonly label = computed(() => this.customLabel() ?? this.status());

  readonly variantClass = computed(() => {
    switch (this.status().toUpperCase()) {
      case 'PUBLISHED':
      case 'CONFIRMED':
      case 'UP':
        return 'badge-success';
      case 'PENDING':
      case 'DRAFT':
        return 'badge-warning';
      case 'CLOSED':
      case 'CANCELLED':
      case 'DOWN':
        return 'badge-danger';
      case 'ADMIN':
        return 'badge-primary';
      case 'CUSTOMER':
        return 'badge-info';
      default:
        return 'badge-neutral';
    }
  });
}
