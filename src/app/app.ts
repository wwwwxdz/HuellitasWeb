import { Component, signal, computed, inject, effect, afterNextRender } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { NotificationService } from './core/services/notification.service';
import { ChatService } from './core/services/chat.service';
import { ToastContainerComponent } from './shared/components/toast-container/toast-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastContainerComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('hw');
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);
  private readonly chatService = inject(ChatService);

  /**
   * Señal derivada por valor (ID) para que actualizaciones de referencia del objeto usuario
   * (ej. tras GET /auth/me o patchUsuario) no redispararen init() ni fetchUnreadCount().
   */
  private readonly authenticatedUserId = computed(
    () => this.authService.usuario()?.id_usuario ?? null,
  );

  constructor() {
    // Inicialización y limpieza reactiva solo cuando cambia la identidad autenticada
    effect(() => {
      const userId = this.authenticatedUserId();
      if (userId) {
        this.notificationService.init();
        this.chatService.fetchUnreadCount();
      } else {
        this.notificationService.reset();
        this.chatService.reset();
      }
    });

    // Validar la sesión al arrancar la aplicación
    this.authService.checkAuth().then();

    // Desvanecer el loader inicial una vez que las fuentes y la app estén listas
    afterNextRender(async () => {
      try {
        if (typeof document !== 'undefined' && 'fonts' in document) {
          await document.fonts.ready;
        }
      } catch {
        // En caso de que document.fonts falle o no esté disponible
      }

      setTimeout(() => {
        if (typeof document !== 'undefined') {
          const loader = document.getElementById('app-loader');
          if (loader) {
            loader.classList.add('loader-fade-out');
            setTimeout(() => loader.remove(), 600);
          }
        }
      }, 400);
    });
  }
}
