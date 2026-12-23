import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthShellComponent } from '../components/auth-shell/auth-shell';
import { ButtonComponent } from '../../../shared/components/button/button';

@Component({
  selector: 'app-banned-page',
  standalone: true,
  imports: [AuthShellComponent, ButtonComponent],
  styleUrl: './banned.scss',
  template: `
    <app-auth-shell>
      <div class="banned-card">
        <div class="banned-card__icon" aria-hidden="true">
          <i class="material-icons">block</i>
        </div>

        <header class="banned-card__header">
          <h1 class="banned-card__title">Cuenta Suspendida</h1>
          <p class="banned-card__subtitle">
            Tu cuenta ha sido suspendida por un administrador debido a una violación de nuestras
            políticas de uso. Si crees que esto es un error, contacta a nuestro equipo de soporte.
          </p>
        </header>

        <div class="banned-card__actions">
          <app-button
            variant="primary"
            size="lg"
            shape="pill"
            icon="arrow_back"
            [fullWidth]="true"
            (btnClick)="goHome()"
          >
            Volver al Inicio
          </app-button>
        </div>
      </div>
    </app-auth-shell>
  `,
})
export class BannedComponent {
  private readonly router = inject(Router);

  goHome(): void {
    localStorage.removeItem('is_banned_user');
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    this.router.navigate(['/']);
  }
}
