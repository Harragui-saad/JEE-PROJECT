import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-unauthorized',
  standalone: true,
  imports: [RouterLink, EmptyStateComponent],
  template: `
    <app-empty-state
      icon="🔒"
      title="Restricted Access"
      [message]="'Your current role (' + auth.role() + ') does not have permission to view this page.'"
    >
      <a routerLink="/events" class="tf-btn tf-btn-secondary">Back to Catalog</a>
      <a routerLink="/login" class="tf-btn tf-btn-primary">Switch Account</a>
    </app-empty-state>
  `,
})
export class UnauthorizedComponent {
  readonly auth = inject(AuthService);
}
