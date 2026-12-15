import { Injectable, signal } from '@angular/core';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  variant: ToastVariant;
  title: string;
  detail?: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly _toasts = signal<ToastMessage[]>([]);
  readonly toasts = this._toasts.asReadonly();

  show(variant: ToastVariant, title: string, detail?: string, durationMs = 5000): void {
    const id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    this._toasts.update((list) => [...list, { id, variant, title, detail }]);

    if (durationMs > 0) {
      setTimeout(() => this.dismiss(id), durationMs);
    }
  }

  success(title: string, detail?: string): void {
    this.show('success', title, detail, 4000);
  }

  error(title: string, detail?: string): void {
    this.show('error', title, detail, 7000);
  }

  warning(title: string, detail?: string): void {
    this.show('warning', title, detail, 6000);
  }

  info(title: string, detail?: string): void {
    this.show('info', title, detail, 4500);
  }

  dismiss(id: string): void {
    this._toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
