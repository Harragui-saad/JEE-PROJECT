import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { catchError, forkJoin, of } from 'rxjs';
import { WhoAmIResponse } from '../../../core/models/customer.model';
import { ActuatorHealthResponse, GatewayRouteDefinition } from '../../../core/models/gateway.model';
import { ApiTraceService } from '../../../core/services/api-trace.service';
import { CustomerApiService } from '../../../core/services/customer-api.service';
import { DiagnosticsApiService } from '../../../core/services/diagnostics-api.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

interface ServiceHealthEntry {
  name: string;
  endpoint: string;
  status: 'UP' | 'DOWN';
}

@Component({
  selector: 'app-admin-diagnostics',
  standalone: true,
  imports: [CommonModule, DatePipe, StatusBadgeComponent],
  template: `
    <div class="diag-grid">
      <section class="tf-card">
        <div class="card-head">
          <h2>Service Health (via API Gateway)</h2>
          <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="runAllChecks()">
            Re-check All
          </button>
        </div>

        <div class="health-list">
          @for (item of healthEntries(); track item.name) {
            <div class="health-row">
              <div>
                <strong>{{ item.name }}</strong>
                <span class="tf-mono sub">{{ item.endpoint }}</span>
              </div>
              <app-status-badge [status]="item.status" />
            </div>
          }
        </div>
      </section>

      <section class="tf-card">
        <div class="card-head">
          <h2>Load Balancing &amp; Config Server</h2>
          <button type="button" class="tf-btn tf-btn-primary tf-btn-sm" (click)="probeLoadBalancing()">
            Probe 6x whoami
          </button>
        </div>

        <div class="demo-box">
          <span class="label">Config Server Demo (<span class="tf-mono">/customer-service/api/customers/config-demo</span>)</span>
          <p class="demo-value">{{ configMessage() || 'Unavailable or Config Server offline' }}</p>
        </div>

        <div class="demo-box">
          <span class="label">Round-Robin Results (<span class="tf-mono">/customer-service/api/customers/whoami</span>)</span>
          @if (whoamiHits().length === 0) {
            <p class="sub">Click "Probe 6x whoami" to verify load-balanced instances.</p>
          } @else {
            <div class="hits">
              @for (hit of whoamiHits(); track $index) {
                <span class="hit-pill tf-mono">{{ hit.service }}:{{ hit.port }}</span>
              }
            </div>
          }
        </div>
      </section>
    </div>

    <section class="tf-card block-gap">
      <div class="card-head">
        <h2>Gateway Routes (<span class="tf-mono">/actuator/gateway/routes</span>)</h2>
      </div>

      @if (routesError()) {
        <div class="tf-alert tf-alert-info">{{ routesError() }}</div>
      } @else if (routes().length === 0) {
        <p class="sub">No dynamic routes reported yet.</p>
      } @else {
        <div class="tf-table-wrap">
          <table class="tf-table">
            <thead>
              <tr>
                <th>Route ID</th>
                <th>Target URI</th>
                <th>Predicate</th>
              </tr>
            </thead>
            <tbody>
              @for (r of routes(); track r.route_id) {
                <tr>
                  <td class="tf-mono"><strong>{{ r.route_id }}</strong></td>
                  <td class="tf-mono">{{ r.uri }}</td>
                  <td class="tf-mono">{{ r.predicate || '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>

    <section class="tf-card block-gap">
      <div class="card-head">
        <h2>Live Gateway Request Trace (<span class="tf-mono">X-Correlation-Id</span> &amp; <span class="tf-mono">X-Served-By</span>)</h2>
        <button type="button" class="tf-btn tf-btn-secondary tf-btn-sm" (click)="trace.clear()">
          Clear Log
        </button>
      </div>

      @if (trace.entries().length === 0) {
        <p class="sub">Make any request to inspect gateway headers and latency.</p>
      } @else {
        <div class="tf-table-wrap">
          <table class="tf-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Method</th>
                <th>URL</th>
                <th>Status</th>
                <th>Latency</th>
                <th>X-Served-By</th>
                <th>Correlation ID</th>
              </tr>
            </thead>
            <tbody>
              @for (entry of trace.entries(); track entry.id) {
                <tr>
                  <td>{{ entry.timestamp | date:'HH:mm:ss' }}</td>
                  <td class="tf-mono"><strong>{{ entry.method }}</strong></td>
                  <td class="tf-mono">{{ entry.url }}</td>
                  <td class="tf-mono">{{ entry.status }}</td>
                  <td class="tf-mono">{{ entry.durationMs }} ms</td>
                  <td class="tf-mono">{{ entry.servedBy || '—' }}</td>
                  <td class="tf-mono">{{ entry.correlationId }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
  styles: [`
    .diag-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }
    .block-gap { margin-top: 1.5rem; }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 1rem;
      h2 { margin: 0; font-size: 1.1rem; }
    }
    .health-list {
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
    }
    .health-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.65rem 0.85rem;
      border: 1px solid var(--tf-border);
      border-radius: var(--tf-radius-sm);
      background: var(--tf-surface-muted);
    }
    .sub {
      display: block;
      color: var(--tf-text-muted);
      font-size: 0.78rem;
    }
    .demo-box {
      padding: 0.75rem 0.9rem;
      border-radius: var(--tf-radius-sm);
      background: var(--tf-surface-muted);
      border: 1px solid var(--tf-border);
      margin-bottom: 0.75rem;

      .label {
        display: block;
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--tf-text-muted);
        margin-bottom: 0.35rem;
      }
      .demo-value {
        margin: 0;
        font-weight: 600;
      }
    }
    .hits {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }
    .hit-pill {
      padding: 0.25rem 0.6rem;
      border-radius: 999px;
      background: var(--tf-primary-soft);
      color: var(--tf-primary);
      font-weight: 700;
    }
    @media (max-width: 860px) {
      .diag-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class AdminDiagnosticsComponent implements OnInit {
  private readonly diagnostics = inject(DiagnosticsApiService);
  private readonly customerApi = inject(CustomerApiService);
  readonly trace = inject(ApiTraceService);

  readonly healthEntries = signal<ServiceHealthEntry[]>([]);
  readonly routes = signal<GatewayRouteDefinition[]>([]);
  readonly routesError = signal<string | null>(null);
  readonly configMessage = signal<string | null>(null);
  readonly whoamiHits = signal<WhoAmIResponse[]>([]);

  ngOnInit(): void {
    this.runAllChecks();
  }

  runAllChecks(): void {
    const check = (obs: ReturnType<DiagnosticsApiService['gatewayHealth']>) =>
      obs.pipe(catchError(() => of({ status: 'DOWN' } as ActuatorHealthResponse)));

    forkJoin({
      gateway: check(this.diagnostics.gatewayHealth()),
      customer: check(this.diagnostics.serviceHealth('customer-service')),
      event: check(this.diagnostics.serviceHealth('event-service')),
      booking: check(this.diagnostics.serviceHealth('booking-service')),
    }).subscribe({
      next: (res) => {
        this.healthEntries.set([
          { name: 'api-gateway', endpoint: '/actuator/health', status: res.gateway.status === 'UP' ? 'UP' : 'DOWN' },
          { name: 'customer-service', endpoint: '/customer-service/actuator/health', status: res.customer.status === 'UP' ? 'UP' : 'DOWN' },
          { name: 'event-service', endpoint: '/event-service/actuator/health', status: res.event.status === 'UP' ? 'UP' : 'DOWN' },
          { name: 'booking-service', endpoint: '/booking-service/actuator/health', status: res.booking.status === 'UP' ? 'UP' : 'DOWN' },
        ]);
      },
    });

    this.diagnostics.gatewayRoutes().subscribe({
      next: (r) => {
        this.routes.set(r);
        this.routesError.set(null);
      },
      error: () => {
        this.routes.set([]);
        this.routesError.set('Gateway /actuator/gateway/routes is not exposed on the running gateway instance.');
      },
    });

    this.customerApi.configDemo(true).subscribe({
      next: (res) => this.configMessage.set(res.message),
      error: () => this.configMessage.set(null),
    });
  }

  probeLoadBalancing(): void {
    this.whoamiHits.set([]);
    forkJoin(
      Array.from({ length: 6 }, () =>
        this.customerApi.whoami(true).pipe(catchError(() => of(null))),
      ),
    ).subscribe({
      next: (results) => {
        this.whoamiHits.set(results.filter((r): r is WhoAmIResponse => r !== null));
      },
    });
  }
}
