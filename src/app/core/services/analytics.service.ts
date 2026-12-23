import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import posthog from 'posthog-js';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private initialized = false;
  private lastIdentifiedId: string | null = null;

  /** Inicializa PostHog una sola vez y suscribe los cambios de ruta SPA ($pageview). */
  init(): void {
    if (!this.isBrowser || this.initialized) return;
    if (!environment.posthogEnabled || !environment.posthogKey) return;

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

    this.initialized = true;

    // Registrar la vista inicial y cada cambio de ruta en Angular
    this.capturePageview();
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => this.capturePageview());
  }

  /** Registra una vista de página con la URL actual. */
  capturePageview(): void {
    if (!this.initialized) return;
    posthog.capture('$pageview', {
      $current_url: window.location.href,
    });
  }

  /** Registra un evento personalizado con propiedades opcionales. */
  capture(eventName: string, properties?: Record<string, unknown>): void {
    if (!this.initialized) return;
    posthog.capture(eventName, properties);
  }

  /** Identifica al usuario autenticado para enlazar su sesión y eventos. */
  identify(userId: string, properties?: Record<string, unknown>): void {
    if (!this.initialized || !userId) return;
    if (this.lastIdentifiedId === userId) return;

    this.lastIdentifiedId = userId;
    posthog.identify(userId, properties);
  }

  /** Limpia la identidad al cerrar sesión. */
  reset(): void {
    if (!this.initialized || !this.lastIdentifiedId) return;
    this.lastIdentifiedId = null;
    posthog.reset();
  }
}
