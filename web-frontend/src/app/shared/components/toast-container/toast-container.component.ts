import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="true">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast" [ngClass]="'toast-' + toast.variant" role="status">
          <div class="toast-body">
            <strong>{{ toast.title }}</strong>
            @if (toast.detail) {
              <p>{{ toast.detail }}</p>
            }
          </div>
          <button
            type="button"
            class="close-btn"
            aria-label="Dismiss notification"
            (click)="toastService.dismiss(toast.id)"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack {
      position: fixed;
      top: 4.5rem;
      right: 1.25rem;
      z-index: 1100;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      max-width: 390px;
      width: calc(100vw - 2.5rem);
      pointer-events: none;
    }
    .toast {
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.85rem 1rem;
      border-radius: var(--tf-radius-sm);
      background: var(--tf-surface);
      border: 1px solid var(--tf-border);
      border-left-width: 4px;
      box-shadow: var(--tf-shadow-lg);
      font-size: 0.86rem;
      animation: slideIn 0.18s ease-out;
    }
    .toast-success { border-left-color: var(--tf-success); }
    .toast-error   { border-left-color: var(--tf-danger); }
    .toast-warning { border-left-color: var(--tf-warning); }
    .toast-info    { border-left-color: var(--tf-info); }
    .toast-body {
      strong { display: block; font-weight: 700; margin-bottom: 0.15rem; }
      p { margin: 0; color: var(--tf-text-muted); font-size: 0.82rem; word-break: break-word; }
    }
    .close-btn {
      background: transparent;
      border: none;
      color: var(--tf-text-muted);
      cursor: pointer;
      padding: 0.15rem;
      line-height: 1;
      &:hover { color: var(--tf-text); }
    }
    @keyframes slideIn {
      from { opacity: 0; transform: translateX(12px); }
      to   { opacity: 1; transform: translateX(0); }
    }
  `],
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
