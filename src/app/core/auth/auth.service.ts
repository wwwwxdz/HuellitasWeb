import { Injectable, inject, PLATFORM_ID, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, firstValueFrom, shareReplay, finalize } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { ConfigService } from '../services/config.service';
import {
  UsuarioSesion,
  LoginResponse,
  RegisterCodeResponse,
  RegisterResponse,
  ResetPasswordPayload,
  Permiso,
  Restriccion,
} from '../models/auth.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly configService = inject(ConfigService);

  private get apiUrl(): string {
    return this.configService.apiUrl();
  }

  // Estado global de sesión basado en señales
  readonly usuario = signal<UsuarioSesion | null>(this.loadFromStorage());
  readonly isAuthenticated = computed(() => !!this.usuario());
  readonly permisos = computed(() => this.usuario()?.permisos ?? ([] as Permiso[]));
  readonly rol = computed(() => this.usuario()?.role?.slug ?? '');
  readonly restricciones = computed(() => this.usuario()?.restricciones ?? ([] as Restriccion[]));
  readonly isLoading = signal<boolean>(false);

  // Deduplicación de peticiones concurrentes a /auth/me
  private inFlightRefresh$: Observable<UsuarioSesion> | null = null;
  private checkAuthPromise: Promise<void> | null = null;

  // Modal global para solicitar inicio de sesión
  readonly showAuthModal = signal<boolean>(false);

  openAuthModal(): void {
    this.showAuthModal.set(true);
  }

  closeAuthModal(): void {
    this.showAuthModal.set(false);
  }

  // --- Persistencia en localStorage ---

  private loadFromStorage(): UsuarioSesion | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    try {
      const raw = localStorage.getItem('usuario');
      return raw ? (JSON.parse(raw) as UsuarioSesion) : null;
    } catch {
      return null;
    }
  }

  private saveToStorage(u: UsuarioSesion): void {
    if (!this.isBrowser) return;
    const minimal: UsuarioSesion = {
      id_usuario: u.id_usuario,
      nombre: u.nombre,
      email: u.email,
      foto_perfil: u.foto_perfil ?? null,
      dni_verificado: Boolean(u.dni_verificado),
      esta_baneado: Boolean(u.esta_baneado),
      id_role: u.id_role,
      role: u.role,
      permisos: u.permisos ?? [],
      ...(u.restricciones ? { restricciones: u.restricciones } : {}),
      ...(u.latitud !== undefined ? { latitud: u.latitud } : {}),
      ...(u.longitud !== undefined ? { longitud: u.longitud } : {}),
      ...(u.radio !== undefined ? { radio: u.radio } : {}),
    };
    localStorage.setItem('usuario', JSON.stringify(minimal));
  }

  getToken(): string | null {
    if (!this.isBrowser) return null;
    return localStorage.getItem('token');
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  // --- Autenticación ---

  /**
   * Sincroniza los datos ligeros de sesión desde GET /api/v1/auth/me.
   * Deduplica automáticamente peticiones concurrentes en vuelo.
   */
  refreshUser(): Observable<UsuarioSesion> {
    if (this.inFlightRefresh$) {
      return this.inFlightRefresh$;
    }

    this.inFlightRefresh$ = this.http.get<UsuarioSesion>(`${this.apiUrl}/auth/me`).pipe(
      tap((u) => {
        if (this.isBrowser) {
          localStorage.setItem('permisos', JSON.stringify(u.permisos ?? []));
        }
        this.saveToStorage(u);
        this.usuario.set(u);
      }),
      finalize(() => {
        this.inFlightRefresh$ = null;
      }),
      shareReplay(1)
    );

    return this.inFlightRefresh$;
  }

  /** Verifica la sesión al arrancar la app (deduplicado) */
  checkAuth(): Promise<void> {
    if (this.checkAuthPromise) {
      return this.checkAuthPromise;
    }

    const token = this.getToken();
    if (!token) {
      this.usuario.set(null);
      return Promise.resolve();
    }

    this.checkAuthPromise = (async () => {
      try {
        this.isLoading.set(true);
        const profile = await firstValueFrom(this.refreshUser());

        if (profile.esta_baneado) {
          if (this.isBrowser) localStorage.setItem('is_banned_user', 'true');
          this.logout();
          this.router.navigate(['/banned']);
        }
      } catch {
        // Token inválido o expirado
        if (this.isBrowser) {
          localStorage.removeItem('token');
          localStorage.removeItem('usuario');
          localStorage.removeItem('permisos');
        }
        this.usuario.set(null);
      } finally {
        this.isLoading.set(false);
        this.checkAuthPromise = null;
      }
    })();

    return this.checkAuthPromise;
  }

  private handleAuthSuccess(res: LoginResponse): void {
    if (this.isBrowser) {
      localStorage.setItem('token', res.token);
      localStorage.setItem('permisos', JSON.stringify(res.usuario.permisos ?? []));
      localStorage.removeItem('is_banned_user');
      this.saveToStorage(res.usuario);
    }
    this.usuario.set(res.usuario);
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/auth/login`, { email, password })
      .pipe(tap((res) => this.handleAuthSuccess(res)));
  }

  loginWithGoogle(accessToken: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/auth/google`, { access_token: accessToken })
      .pipe(tap((res) => this.handleAuthSuccess(res)));
  }

  loginWithFacebook(accessToken: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/auth/facebook`, { access_token: accessToken })
      .pipe(tap((res) => this.handleAuthSuccess(res)));
  }

  requestRegisterCode(email: string): Observable<RegisterCodeResponse> {
    return this.http.post<RegisterCodeResponse>(`${this.apiUrl}/auth/request-register-code`, { email });
  }

  registerWithCode(payload: { email: string; code: string; nombre: string; password: string }): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${this.apiUrl}/auth/register-with-code`, payload);
  }

  requestCode(identifier: string): Observable<{ message: string; code?: string }> {
    return this.http.post<{ message: string; code?: string }>(`${this.apiUrl}/auth/request-code`, { identifier });
  }

  resetPassword(payload: ResetPasswordPayload): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/auth/reset-password`, payload);
  }

  logout(withReturnUrl = false): void {
    const token = this.getToken();

    const clearSession = () => {
      this.inFlightRefresh$ = null;
      this.checkAuthPromise = null;
      if (this.isBrowser) {
        localStorage.removeItem('token');
        localStorage.removeItem('usuario');
        localStorage.removeItem('permisos');
        localStorage.removeItem('is_banned_user');
      }
      this.usuario.set(null);

      const extras = withReturnUrl ? { queryParams: { returnUrl: this.router.url } } : {};
      this.router.navigate(['/login'], extras);
    };

    if (token) {
      this.http.post(`${this.apiUrl}/auth/logout`, {}).subscribe({
        next: () => clearSession(),
        error: () => clearSession(),
      });
    } else {
      clearSession();
    }
  }

  // --- Permisos y restricciones ---

  hasRestriccion(tipo: 'comentario' | 'publicacion' | 'perfil' | 'chat'): boolean {
    const restricciones = this.restricciones();
    if (!restricciones.length) return false;
    const ahora = new Date();
    return restricciones.some((r) => r.tipo === tipo && r.activo !== false && new Date(r.hasta) > ahora);
  }

  /** Actualiza parcialmente el estado local del usuario */
  patchUsuario(patch: Partial<UsuarioSesion>): void {
    const current = this.usuario();
    if (!current) return;
    const updated: UsuarioSesion = { ...current, ...patch };
    this.saveToStorage(updated);
    this.usuario.set(updated);
  }
}
