import { Component, inject, signal, computed, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { handleEmailSpaceKey } from '../../../../core/utils/pet.utils';
import { CodeInputComponent } from '../../../../shared/components/code-input/code-input';
import { BackButtonComponent } from '../../../../shared/components/back-button/back-button';

@Component({
  selector: 'app-register-form',
  standalone: true,
  imports: [FormsModule, CodeInputComponent, BackButtonComponent],
  templateUrl: './register-form.html',
  styleUrl: './register-form.scss',
})
export class RegisterFormComponent {
  private readonly authService = inject(AuthService);

  readonly switchToLogin = output<void>();
  readonly registered = output<string>();

  readonly isLoading = signal(false);
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly registerStep = signal(1);
  readonly codigoOTP = signal<string>('');
  readonly error = signal('');
  readonly successMessage = signal('');
  readonly copiedCode = signal(false);

  generatedCode = '';
  registerData = { nombre: '', email: '', password: '', confirmPassword: '' };

  readonly isCodeValid = computed(() => {
    const fullCode = this.codigoOTP();
    return fullCode.length === 6 && fullCode === this.generatedCode;
  });

  copyCode(codeToCopy: string): void {
    if (!codeToCopy) return;
    navigator.clipboard.writeText(codeToCopy).then(() => {
      this.copiedCode.set(true);
      setTimeout(() => this.copiedCode.set(false), 2000);
    });
  }

  onBack(): void {
    this.error.set('');
    if (this.registerStep() === 2) {
      this.successMessage.set('');
      this.registerStep.set(1);
      return;
    }
    this.switchToLogin.emit();
  }

  onRegister(): void {
    this.error.set('');

    if (this.registerStep() === 1) {
      if (!this.registerData.nombre.trim()) {
        this.error.set('Ingresa tu nombre.');
        return;
      }

      if (!this.registerData.email.trim()) {
        this.error.set('Ingresa un correo electrónico válido.');
        return;
      }

      if (!this.registerData.password || this.registerData.password.length < 6) {
        this.error.set('La contraseña debe tener al menos 6 caracteres.');
        return;
      }

      if (this.registerData.password !== this.registerData.confirmPassword) {
        this.error.set('Las contraseñas no coinciden.');
        return;
      }

      this.isLoading.set(true);
      this.authService
        .requestRegisterCode(this.registerData.email)
        .pipe(finalize(() => this.isLoading.set(false)))
        .subscribe({
          next: (res) => {
            this.registerStep.set(2);
            this.generatedCode = res.code || '';
            this.codigoOTP.set('');
            this.successMessage.set(
              this.generatedCode
                ? `Código de prueba: ${this.generatedCode}`
                : 'Código de verificación enviado a tu correo.',
            );
          },
          error: (err) => {
            this.error.set(err.error?.error || 'Error al enviar el código.');
          },
        });
      return;
    }

    const fullCode = this.codigoOTP();
    if (fullCode !== this.generatedCode) {
      this.error.set('Código de verificación incorrecto.');
      return;
    }

    this.isLoading.set(true);
    const createdEmail = this.registerData.email;

    this.authService
      .registerWithCode({
        email: createdEmail,
        code: fullCode,
        nombre: this.registerData.nombre.trim(),
        password: this.registerData.password,
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          this.registerData = { nombre: '', email: '', password: '', confirmPassword: '' };
          this.registered.emit(createdEmail);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.error.set(err.error?.error || 'Error al crear la cuenta. Verifica el código.');
        },
      });
  }

  handleEmailKeyDown(event: KeyboardEvent): void {
    const next = handleEmailSpaceKey(event, this.registerData.email);
    if (next !== null) this.registerData.email = next;
  }
}
