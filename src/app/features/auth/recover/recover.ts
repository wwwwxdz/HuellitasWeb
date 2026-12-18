import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthShellComponent } from '../components/auth-shell/auth-shell';
import { CodeInputComponent } from '../../../shared/components/code-input/code-input';

@Component({
  selector: 'app-recover-page',
  standalone: true,
  imports: [FormsModule, RouterLink, AuthShellComponent, CodeInputComponent],
  templateUrl: './recover.html',
  styleUrl: './recover.scss',
})
export class RecoverComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  readonly step = signal(1);
  readonly isLoading = signal(false);
  readonly showPassword = signal(false);
  readonly codigoOTP = signal('');
  readonly error = signal('');
  readonly successMessage = signal('');

  generatedCode = '';
  identifier = '';
  newPassword = '';
  confirmPassword = '';

  readonly codeValidated = computed(() => this.codigoOTP().length === 6);

  onSendIdentifier(): void {
    this.error.set('');
    if (!this.identifier) {
      this.error.set('Ingresa tu correo electrónico.');
      return;
    }

    this.isLoading.set(true);

    this.authService
      .requestCode(this.identifier)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (res) => {
          this.step.set(2);
          this.generatedCode = res.code || '';
          this.codigoOTP.set('');
          this.successMessage.set(
            this.generatedCode
              ? `Código de prueba: ${this.generatedCode}`
              : 'Código enviado. Revisa tu correo.',
          );
        },
        error: (err) => {
          this.error.set(err.error?.error || 'Usuario no encontrado.');
        },
      });
  }

  onResetPassword(): void {
    this.error.set('');

    if (!this.newPassword || !this.confirmPassword) {
      this.error.set('Completa ambos campos de contraseña.');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }
    if (this.newPassword.length < 6) {
      this.error.set('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    this.isLoading.set(true);

    this.authService
      .resetPassword({
        identifier: this.identifier,
        code: this.codigoOTP(),
        new_password: this.newPassword,
      })
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          this.successMessage.set('¡Contraseña actualizada con éxito! Redirigiendo...');
          setTimeout(() => this.router.navigate(['/login']), 2000);
        },
        error: (err) => {
          this.error.set(err.error?.error || 'Error al restablecer contraseña.');
        },
      });
  }
}
