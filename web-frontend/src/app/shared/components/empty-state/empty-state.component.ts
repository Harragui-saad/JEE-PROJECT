import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="empty-card tf-card">
      <div class="empty-icon" aria-hidden="true">{{ icon() }}</div>
      <h3>{{ title() }}</h3>
      <p>{{ message() }}</p>
      <div class="empty-actions">
        <ng-content />
      </div>
    </div>
  `,
  styles: [`
    .empty-card {
      text-align: center;
      padding: 2.75rem 1.5rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.45rem;
    }
    .empty-icon {
      font-size: 2.25rem;
      margin-bottom: 0.25rem;
    }
    h3 {
      margin: 0;
      font-size: 1.1rem;
      font-weight: 700;
    }
    p {
      margin: 0;
      color: var(--tf-text-muted);
      max-width: 440px;
      font-size: 0.92rem;
    }
    .empty-actions {
      margin-top: 0.85rem;
      display: flex;
      gap: 0.65rem;
      flex-wrap: wrap;
      justify-content: center;
    }
  `],
})
export class EmptyStateComponent {
  readonly icon = input('🎫');
  readonly title = input.required<string>();
  readonly message = input.required<string>();
}
