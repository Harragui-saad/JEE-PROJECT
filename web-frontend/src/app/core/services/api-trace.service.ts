import { Injectable, signal } from '@angular/core';
import { ApiTraceEntry } from '../models/gateway.model';

@Injectable({ providedIn: 'root' })
export class ApiTraceService {
  private readonly _entries = signal<ApiTraceEntry[]>([]);
  readonly entries = this._entries.asReadonly();

  record(entry: ApiTraceEntry): void {
    this._entries.update((prev) => [entry, ...prev].slice(0, 25));
  }

  clear(): void {
    this._entries.set([]);
  }
}
