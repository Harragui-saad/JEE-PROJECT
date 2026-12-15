import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (open()) {
      <div class="backdrop" role="dialog" aria-modal="true" [attr.aria-label]="title()">
        <div class="dialog tf-card">
          <h3>{{ title() }}</h3>
          <p>{{ message() }}</p>
          <div class="actions">
            <button type="button" class="tf-btn tf-btn-secondary" (click)="cancelled.emit()">
              {{ cancelLabel() }}
            </button>
            <button
              type="button"
              class="tf-btn"
              [class.tf-btn-danger]="destructive()"
              [class.tf-btn-primary]="!destructive()"
              (click)="confirmed.emit()"
            >
              {{ confirmLabel() }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.55);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      z-index: 1000;
    }
    .dialog {
      max-width: 430px;
      width: 100%;
      box-shadow: var(--tf-shadow-lg);
      h3 { margin: 0 0 0.5rem; font-size: 1.1rem; }
      p { margin: 0 0 1.25rem; color: var(--tf-text-muted); font-size: 0.92rem; }
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.65rem;
    }
  `],
})
export class ConfirmDialogComponent {
  readonly open = input(false);
  readonly title = input('Confirm Action');
  readonly message = input('Are you sure you want to proceed?');
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  readonly destructive = input(true);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
}
