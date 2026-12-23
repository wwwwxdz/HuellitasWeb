import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import type { PostHog } from 'posthog-js';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private posthogClient: PostHog | null = null;
  private initStarted = false;
  private lastIdentifiedId: string | null = null;
  private pendingActions: Array<(client: PostHog) => void> = [];

  /** Carga PostHog de forma diferida (lazy chunk) para no bloquear el bundle inicial. */
  init(): void {
    if (!this.isBrowser || this.initStarted) return;
    if (!environment.posthogEnabled || !environment.posthogKey) return;

    this.initStarted = true;

    const loadPosthog = async () => {
      try {
        const { default: posthog } = await import('posthog-js');
        posthog.init(environment.posthogKey, {
          api_host: environment.posthogHost,
          person_profiles: 'identified_only',
          capture_pageview: false,
          capture_pageleave: true,
          autocapture: true,
        });

        posthog.register({
          env: environment.production ? 'production' : 'development',
          app: 'huellitas-web',
        });

        this.posthogClient = posthog;
        this.flushPendingActions(posthog);

        // Registrar la vista inicial y cada cambio de ruta en Angular
        this.capturePageview();
        this.router.events
          .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
          .subscribe(() => this.capturePageview());
      } catch {
        // Silenciar si un adblocker o red bloquea el chunk de analíticas
      }
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void })
        .requestIdleCallback(() => void loadPosthog(), { timeout: 2500 });
    } else {
      setTimeout(() => void loadPosthog(), 1500);
    }
  }

  /** Registra una vista de página con la URL actual. */
  capturePageview(): void {
    if (!this.initStarted) return;
    const url = window.location.href;
    this.enqueueOrRun((client) => client.capture('$pageview', { $current_url: url }));
  }

  /** Registra un evento personalizado con propiedades opcionales. */
  capture(eventName: string, properties?: Record<string, unknown>): void {
    if (!this.initStarted) return;
    this.enqueueOrRun((client) => client.capture(eventName, properties));
  }

  /** Identifica al usuario autenticado para enlazar su sesión y eventos. */
  identify(userId: string, properties?: Record<string, unknown>): void {
    if (!this.initStarted || !userId) return;
    if (this.lastIdentifiedId === userId) return;

    this.lastIdentifiedId = userId;
    this.enqueueOrRun((client) => client.identify(userId, properties));
  }

  /** Limpia la identidad al cerrar sesión. */
  reset(): void {
    if (!this.initStarted || !this.lastIdentifiedId) return;
    this.lastIdentifiedId = null;
    this.enqueueOrRun((client) => client.reset());
  }

  private enqueueOrRun(action: (client: PostHog) => void): void {
    if (this.posthogClient) {
      action(this.posthogClient);
    } else {
      this.pendingActions.push(action);
    }
  }

  private flushPendingActions(client: PostHog): void {
    for (const action of this.pendingActions) {
      action(client);
    }
    this.pendingActions = [];
  }
}
