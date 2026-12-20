import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../../environments/environment';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }) => GoogleTokenClient;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2;
      };
    };
  }
}

@Injectable({ providedIn: 'root' })
export class GoogleAuthService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private scriptLoadPromise: Promise<void> | null = null;

  /** Carga bajo demanda el SDK oficial de Google Identity Services */
  private loadGsiScript(): Promise<void> {
    if (!this.isBrowser) {
      return Promise.reject(new Error('Google Auth solo está disponible en el navegador.'));
    }

    if (window.google?.accounts?.oauth2) {
      return Promise.resolve();
    }

    if (this.scriptLoadPromise) {
      return this.scriptLoadPromise;
    }

    this.scriptLoadPromise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://accounts.google.com/gsi/client"]'
      );

      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener(
          'error',
          () => {
            this.scriptLoadPromise = null;
            reject(new Error('No se pudo cargar el servicio de Google.'));
          },
          { once: true }
        );
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        this.scriptLoadPromise = null;
        reject(new Error('No se pudo cargar el servicio de Google. Verifica tu conexión.'));
      };
      document.head.appendChild(script);
    });

    return this.scriptLoadPromise;
  }

  /**
   * Abre el popup oficial de Google y devuelve el `access_token` de OAuth 2.0
   * para validarlo en el backend (`POST /api/v1/auth/google`).
   */
  async requestAccessToken(): Promise<string> {
    const clientId = environment.googleClientId;
    if (!clientId) {
      throw new Error('Falta configurar googleClientId en el entorno.');
    }

    await this.loadGsiScript();

    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      throw new Error('Google Identity Services no se inicializó correctamente.');
    }

    return new Promise<string>((resolve, reject) => {
      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        callback: (response) => {
          if (response.error) {
            reject(new Error(response.error_description || 'No se pudo autenticar con Google.'));
            return;
          }
          if (!response.access_token) {
            reject(new Error('Google no devolvió un token de acceso válido.'));
            return;
          }
          resolve(response.access_token);
        },
        error_callback: (err) => {
          if (err?.type === 'popup_closed') {
            reject(new Error('POPUP_CLOSED'));
            return;
          }
          if (err?.type === 'popup_failed_to_open') {
            reject(new Error('El navegador bloqueó la ventana emergente de Google.'));
            return;
          }
          reject(new Error(err?.message || 'Error al abrir la ventana de Google.'));
        },
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    });
  }
}
