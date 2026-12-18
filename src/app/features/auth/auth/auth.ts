import { Component, signal } from '@angular/core';
import { AuthShellComponent } from '../components/auth-shell/auth-shell';
import { LoginFormComponent } from '../components/login-form/login-form';
import { RegisterFormComponent } from '../components/register-form/register-form';

type AuthMode = 'login' | 'register';

@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [AuthShellComponent, LoginFormComponent, RegisterFormComponent],
  templateUrl: './auth.html',
  styleUrl: './auth.scss',
})
export class AuthComponent {
  readonly mode = signal<AuthMode>('login');
  readonly prefillEmail = signal('');
  readonly prefillSuccess = signal('');

  setMode(newMode: AuthMode): void {
    this.mode.set(newMode);
    if (newMode === 'register') {
      this.prefillSuccess.set('');
    }
  }

  onRegistered(email: string): void {
    this.prefillEmail.set(email);
    this.prefillSuccess.set('¡Cuenta creada con éxito! Ahora puedes iniciar sesión.');
    this.mode.set('login');
  }
}
