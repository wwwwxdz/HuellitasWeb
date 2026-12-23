import { Component, signal, computed, inject, effect, afterNextRender } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { NotificationService } from './core/services/notification.service';
import { ChatService } from './core/services/chat.service';
import { AnalyticsService } from './core/services/analytics.service';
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
  private readonly analyticsService = inject(AnalyticsService);

  /**
   * Señal derivada por valor (ID) para que actualizaciones de referencia del objeto usuario
   * (ej. tras GET /auth/me o patchUsuario) no redispararen init() ni fetchUnreadCount().
   */
  private readonly authenticatedUserId = computed(
    () => this.authService.usuario()?.id_usuario ?? null,
  );

  constructor() {
    // Inicializar analíticas (PostHog)
    this.analyticsService.init();

    // Inicialización y limpieza reactiva solo cuando cambia la identidad autenticada
    effect(() => {
      const userId = this.authenticatedUserId();
      if (userId) {
        const user = this.authService.usuario();
        this.analyticsService.identify(userId, {
          email: user?.email,
          name: user?.nombre,
          role: user?.role?.slug ?? 'usuario',
        });
        this.notificationService.init();
        this.chatService.fetchUnreadCount();
      } else {
        this.analyticsService.reset();
        this.notificationService.reset();
        this.chatService.reset();
      }
    });

    // Validar la sesión al arrancar la aplicación
    this.authService.checkAuth().then();

    // Desvanecer el loader inicial rápido sin bloquear el LCP esperando fuentes lentas
    afterNextRender(async () => {
      try {
        if (typeof document !== 'undefined' && 'fonts' in document) {
          await Promise.race([
            document.fonts.ready,
            new Promise((resolve) => setTimeout(resolve, 250)),
          ]);
        }
      } catch {
        // En caso de que document.fonts falle o no esté disponible
      }

      if (typeof document !== 'undefined') {
        const loader = document.getElementById('app-loader');
        if (loader) {
          loader.classList.add('loader-fade-out');
          setTimeout(() => loader.remove(), 400);
        }
      }
    });
  }
}
