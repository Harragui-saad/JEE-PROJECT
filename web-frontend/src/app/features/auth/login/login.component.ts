import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  template: `
    <section class="login-page">
      <div class="login-card">
        <h1>Connexion</h1>
        <p class="muted">
          L'authentification est confiée à Keycloak (realm <code>ticketflow</code>, client
          <code>web-frontend</code>, flux Authorization Code + PKCE).
        </p>
        <button type="button" class="tf-btn tf-btn-primary" (click)="signIn()">
          Se connecter avec Keycloak
        </button>
        <p class="hint">
          Comptes de test : salma, youssef (CUSTOMER) · karim (ORGANIZER) · amina (ADMIN).
          Mot de passe = identifiant.
        </p>
      </div>
    </section>
  `,
  styles: [`
    .login-page { display: flex; justify-content: center; padding: 3rem 0; }
    .login-card {
      display: grid;
      gap: 1rem;
      width: 100%;
      max-width: 440px;
      padding: 2rem;
      border: 1px solid var(--tf-border);
      border-radius: var(--tf-radius-sm);
      background: #fff;
    }
    .muted, .hint { color: var(--tf-text-muted); }
    .hint { font-size: 0.85rem; }
  `],
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  signIn(): void {
    this.auth.login(this.route.snapshot.queryParamMap.get('returnUrl') ?? '/events');
  }
}
