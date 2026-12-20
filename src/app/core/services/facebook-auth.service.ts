import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../../environments/environment';

interface FacebookLoginResponse {
  status: 'connected' | 'not_authorized' | 'unknown';
  authResponse?: {
    accessToken: string;
    userID: string;
    expiresIn: number;
  };
}

interface FacebookSDK {
  init: (params: {
    appId: string;
    cookie?: boolean;
    xfbml?: boolean;
    version: string;
  }) => void;
  login: (
    callback: (response: FacebookLoginResponse) => void,
    options?: { scope?: string; return_scopes?: boolean }
  ) => void;
}

declare global {
  interface Window {
    FB?: FacebookSDK;
    fbAsyncInit?: () => void;
  }
}

@Injectable({ providedIn: 'root' })
export class FacebookAuthService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly sdkVersion = 'v20.0';
  private sdkLoadPromise: Promise<void> | null = null;
  private initialized = false;

  /** Carga bajo demanda e inicializa el SDK oficial de JavaScript de Facebook */
  private loadFacebookSdk(): Promise<void> {
    if (!this.isBrowser) {
      return Promise.reject(new Error('Facebook Login solo está disponible en el navegador.'));
    }

    const appId = environment.facebookAppId;
    if (!appId) {
      return Promise.reject(new Error('Falta configurar facebookAppId en el entorno.'));
    }

    if (window.FB && this.initialized) {
      return Promise.resolve();
    }

    if (this.sdkLoadPromise) {
      return this.sdkLoadPromise;
    }

    this.sdkLoadPromise = new Promise<void>((resolve, reject) => {
      window.fbAsyncInit = () => {
        if (!window.FB) {
          this.sdkLoadPromise = null;
          reject(new Error('No se pudo inicializar el SDK de Facebook.'));
          return;
        }
        window.FB.init({
          appId,
          cookie: false,
          xfbml: false,
          version: this.sdkVersion,
        });
        this.initialized = true;
        resolve();
      };

      const existing = document.getElementById('facebook-jssdk') as HTMLScriptElement | null;
      if (existing) {
        if (window.FB) {
          window.fbAsyncInit();
        }
        return;
      }

      const script = document.createElement('script');
      script.id = 'facebook-jssdk';
      script.src = 'https://connect.facebook.net/es_LA/sdk.js';
      script.async = true;
      script.defer = true;
      script.onerror = () => {
        this.sdkLoadPromise = null;
        reject(new Error('No se pudo cargar el servicio de Facebook. Verifica tu conexión.'));
      };
      document.head.appendChild(script);
    });

    return this.sdkLoadPromise;
  }

  /**
   * Abre el popup oficial de Facebook y devuelve el `access_token`
   * para validarlo en el backend (`POST /api/v1/auth/facebook`).
   */
  async requestAccessToken(): Promise<string> {
    await this.loadFacebookSdk();

    const fb = window.FB;
    if (!fb) {
      throw new Error('El SDK de Facebook no está disponible.');
    }

    return new Promise<string>((resolve, reject) => {
      fb.login(
        (response) => {
          if (response.status === 'connected' && response.authResponse?.accessToken) {
            resolve(response.authResponse.accessToken);
            return;
          }
          reject(new Error('POPUP_CLOSED'));
        },
        { scope: 'public_profile,email', return_scopes: true }
      );
    });
  }
}
