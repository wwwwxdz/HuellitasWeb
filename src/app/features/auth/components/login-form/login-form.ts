import { Component, inject, signal, input, output, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { GoogleAuthService } from '../../../../core/services/google-auth.service';
import { FacebookAuthService } from '../../../../core/services/facebook-auth.service';
import { LoginResponse } from '../../../../core/models/auth.model';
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
  private readonly googleAuthService = inject(GoogleAuthService);
  private readonly facebookAuthService = inject(FacebookAuthService);

  readonly initialEmail = input<string>('');
  readonly initialSuccess = input<string>('');
  readonly switchToRegister = output<void>();

  readonly isLoading = signal(false);
  readonly isGoogleLoading = signal(false);
  readonly isFacebookLoading = signal(false);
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
        this.handleLoginSuccess(res);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.handleLoginError(err, 'Credenciales incorrectas. Verifica tu correo y contraseña.');
      },
    });
  }

  async onGoogleLogin(): Promise<void> {
    if (this.isLoading() || this.isGoogleLoading() || this.isFacebookLoading()) return;

    this.error.set('');
    this.successMessage.set('');
    this.isGoogleLoading.set(true);

    try {
      const accessToken = await this.googleAuthService.requestAccessToken();

      this.authService.loginWithGoogle(accessToken).subscribe({
        next: (res) => {
          this.isGoogleLoading.set(false);
          this.handleLoginSuccess(res);
        },
        error: (err) => {
          this.isGoogleLoading.set(false);
          this.handleLoginError(err, 'No se pudo iniciar sesión con Google. Intenta de nuevo.');
        },
      });
    } catch (err: unknown) {
      this.isGoogleLoading.set(false);
      const message = err instanceof Error ? err.message : '';
      if (message === 'POPUP_CLOSED') {
        return; // El usuario cerró el popup voluntariamente
      }
      this.error.set(message || 'No se pudo conectar con Google. Intenta de nuevo.');
    }
  }

  async onFacebookLogin(): Promise<void> {
    if (this.isLoading() || this.isGoogleLoading() || this.isFacebookLoading()) return;

    this.error.set('');
    this.successMessage.set('');
    this.isFacebookLoading.set(true);

    try {
      const accessToken = await this.facebookAuthService.requestAccessToken();

      this.authService.loginWithFacebook(accessToken).subscribe({
        next: (res) => {
          this.isFacebookLoading.set(false);
          this.handleLoginSuccess(res);
        },
        error: (err) => {
          this.isFacebookLoading.set(false);
          this.handleLoginError(err, 'No se pudo iniciar sesión con Facebook. Intenta de nuevo.');
        },
      });
    } catch (err: unknown) {
      this.isFacebookLoading.set(false);
      const message = err instanceof Error ? err.message : '';
      if (message === 'POPUP_CLOSED') {
        return; // El usuario canceló el popup voluntariamente
      }
      this.error.set(message || 'No se pudo conectar con Facebook. Intenta de nuevo.');
    }
  }

  private handleLoginSuccess(res: LoginResponse): void {
    if (res.usuario?.esta_baneado) {
      localStorage.setItem('is_banned_user', 'true');
      this.router.navigate(['/banned']);
      return;
    }

    this.successMessage.set(`¡Bienvenido, ${res.usuario.nombre}!`);
    const returnUrl = this.getSafeReturnUrl(this.route.snapshot.queryParams['returnUrl']);
    setTimeout(() => this.router.navigateByUrl(returnUrl), 150);
  }

  private handleLoginError(err: { status?: number; error?: { error?: string } }, fallback401: string): void {
    const msg = (err.error?.error || '').toLowerCase();

    if (err.status === 403 || msg.includes('baneado')) {
      localStorage.setItem('is_banned_user', 'true');
      this.router.navigate(['/banned']);
      return;
    }

    if (err.status === 401) {
      this.error.set(fallback401);
    } else {
      this.error.set(err.error?.error || 'Error al iniciar sesión. Intenta de nuevo.');
    }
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
