import { Component, inject, signal, input, output, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { handleEmailSpaceKey } from '../../../../core/utils/pet.utils';

@Component({
  selector: 'app-login-form',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login-form.html',
  styleUrl: './login-form.scss',
})
export class LoginFormComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  readonly initialEmail = input<string>('');
  readonly initialSuccess = input<string>('');
  readonly switchToRegister = output<void>();

  readonly isLoading = signal(false);
  readonly showPassword = signal(false);
  readonly error = signal('');
  readonly successMessage = signal('');

  loginData = { email: '', password: '' };
  rememberMe = true;

  constructor() {
    effect(() => {
      const email = this.initialEmail();
      if (email) {
        this.loginData.email = email;
      }
      const msg = this.initialSuccess();
      if (msg) {
        this.successMessage.set(msg);
      }
    });
  }

  onLogin(): void {
    this.error.set('');
    if (!this.loginData.email || !this.loginData.password) {
      this.error.set('Por favor completa todos los campos.');
      return;
    }

    this.isLoading.set(true);

    this.authService.login(this.loginData.email, this.loginData.password).subscribe({
      next: (res) => {
        this.isLoading.set(false);

        if (res.usuario?.esta_baneado) {
          localStorage.setItem('is_banned_user', 'true');
          this.router.navigate(['/banned']);
          return;
        }

        this.successMessage.set(`¡Bienvenido, ${res.usuario.nombre}!`);
        const returnUrl = this.getSafeReturnUrl(this.route.snapshot.queryParams['returnUrl']);
        setTimeout(() => this.router.navigateByUrl(returnUrl), 150);
      },
      error: (err) => {
        this.isLoading.set(false);
        const msg = (err.error?.error || '').toLowerCase();

        if (err.status === 403 || msg.includes('baneado')) {
          localStorage.setItem('is_banned_user', 'true');
          this.router.navigate(['/banned']);
          return;
        }

        if (err.status === 401) {
          this.error.set('Credenciales incorrectas. Verifica tu correo y contraseña.');
        } else {
          this.error.set(err.error?.error || 'Error al iniciar sesión. Intenta de nuevo.');
        }
      },
    });
  }

  handleEmailKeyDown(event: KeyboardEvent): void {
    const next = handleEmailSpaceKey(event, this.loginData.email);
    if (next !== null) this.loginData.email = next;
  }

  private getSafeReturnUrl(raw: unknown): string {
    if (typeof raw !== 'string') return '/';
    const trimmed = raw.trim();
    if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('://')) {
      return '/';
    }
    return trimmed;
  }
}
