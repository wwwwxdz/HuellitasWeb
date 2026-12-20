import { HttpInterceptorFn, HttpErrorResponse, HttpContextToken } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { catchError, throwError, EMPTY } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ConfigService } from '../services/config.service';

/**
 * Marca una petición HTTP como pública para omitir el header `Authorization`
 * y evitar peticiones CORS preflight (OPTIONS) innecesarias en GET públicos.
 */
export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);

/**
 * Verifica de forma estricta que la URL destino pertenezca al mismo origin
 * de nuestra API activa (o sea una ruta relativa interna), evitando filtrar
 * el JWT hacia dominios externos.
 */
function isTrustedApiUrl(reqUrl: string, activeApiUrl: string): boolean {
  if (reqUrl.startsWith('/') && !reqUrl.startsWith('//')) {
    return true;
  }

  try {
    const target = new URL(reqUrl);
    const api = new URL(activeApiUrl);
    return target.origin === api.origin && target.pathname.startsWith(api.pathname);
  } catch {
    return false;
  }
}

export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authService = inject(AuthService);
  const configService = inject(ConfigService);
  const platformId = inject(PLATFORM_ID);
  const isBrowser = isPlatformBrowser(platformId);

  // No agregar token a peticiones externas (Cloudinary, Facebook, CDNs, etc.)
  const activeApiUrl = configService.apiUrl();
  if (!isTrustedApiUrl(req.url, activeApiUrl) || req.context.get(SKIP_AUTH)) {
    return next(req);
  }

  const token = isBrowser ? localStorage.getItem('token') : null;
  if (token) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (!isBrowser) return EMPTY;

      const msg = (error.error?.error || '').toLowerCase();
      const isBanned = msg.includes('baneado') || msg.includes('suspendido');

      if (isBanned && isBrowser) {
        localStorage.setItem('is_banned_user', 'true');
        router.navigate(['/banned']);
        return throwError(() => error);
      }

      if (error.status === 401 && isBrowser) {
        localStorage.removeItem('is_banned_user');
        authService.logout(true);
      }

      if (error.status === 403) {
        // Refrescar permisos en tiempo real ante rechazo del backend
        authService.refreshUser().subscribe();
      }

      return throwError(() => error);
    })
  );
};
