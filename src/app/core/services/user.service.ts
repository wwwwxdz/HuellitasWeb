import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, Observable, of, tap } from 'rxjs';
import { ConfigService } from './config.service';
import { AuthService } from '../auth/auth.service';
import { UserGeoPreferences, UsuarioMencion } from '../models/user.model';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly configService = inject(ConfigService);
  private readonly authService = inject(AuthService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private static readonly GEO_STORAGE_PREFIX = 'huellitas_geo_pref_';

  private geoCache = new Map<string, UserGeoPreferences | null>();
  private geoInFlight = new Map<string, Promise<UserGeoPreferences | null>>();

  private get apiUrl(): string {
    return this.configService.apiUrl();
  }

  private getGeoStorageKey(userId?: string | null): string {
    return `${UserService.GEO_STORAGE_PREFIX}${userId || 'guest'}`;
  }

  /**
   * Parsea la ubicación del usuario y la normaliza a { lat, lng, radio_km }.
   * Si el usuario no tiene ubicación configurada, devuelve null.
   */
  parseUserGeoPreferences(raw: any): UserGeoPreferences | null {
    if (!raw) return null;

    const lat = raw.latitud !== undefined && raw.latitud !== null ? Number(raw.latitud) : null;
    const lng = raw.longitud !== undefined && raw.longitud !== null ? Number(raw.longitud) : null;
    const radio = raw.radio !== undefined && raw.radio !== null ? Number(raw.radio) : null;

    if (lat === null || lng === null || isNaN(lat) || isNaN(lng)) return null;

    const radio_km = radio && radio > 0 ? Math.round(radio / 1000) : 10;

    return { lat, lng, radio_km };
  }

  /**
   * Lee de forma síncrona las preferencias geográficas cacheadas (sesión o localStorage).
   * Permite inicializar mapas en 0ms sin saltos visuales.
   */
  getCachedGeoPreferences(): UserGeoPreferences | null {
    const user = this.authService.usuario();

    // 1. Si /auth/me ya incluye latitud/longitud, usarlo directo sin HTTP extra
    const fromSession = this.parseUserGeoPreferences(user);
    if (fromSession) {
      if (user?.id_usuario) {
        this.geoCache.set(user.id_usuario, fromSession);
      }
      return fromSession;
    }

    const userId = user?.id_usuario ?? null;

    // 2. Caché en memoria
    if (userId && this.geoCache.has(userId)) {
      return this.geoCache.get(userId) ?? null;
    }

    // 3. Caché en localStorage (usuario autenticado o invitado)
    if (!this.isBrowser) return null;
    try {
      const raw = localStorage.getItem(this.getGeoStorageKey(userId));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<UserGeoPreferences>;
      if (
        typeof parsed.lat === 'number' &&
        typeof parsed.lng === 'number' &&
        !isNaN(parsed.lat) &&
        !isNaN(parsed.lng)
      ) {
        const pref: UserGeoPreferences = {
          lat: parsed.lat,
          lng: parsed.lng,
          radio_km: typeof parsed.radio_km === 'number' && parsed.radio_km > 0 ? parsed.radio_km : 10,
        };
        if (userId) this.geoCache.set(userId, pref);
        return pref;
      }
    } catch {
      // Ignorar storage corrupto
    }
    return null;
  }

  /** Guarda preferencias geográficas en memoria y localStorage */
  saveGeoPreferencesCache(pref: UserGeoPreferences, userId?: string | null): void {
    const resolvedId = userId !== undefined ? userId : (this.authService.usuario()?.id_usuario ?? null);
    if (resolvedId) {
      this.geoCache.set(resolvedId, pref);
    }
    if (this.isBrowser) {
      try {
        localStorage.setItem(this.getGeoStorageKey(resolvedId), JSON.stringify(pref));
      } catch {
        // Ignorar errores de cuota en localStorage
      }
    }
  }

  /**
   * Obtiene las preferencias geográficas del usuario autenticado leyendo su ID
   * desde el signal centralizado de AuthService y consultando GET /usuarios/:id
   * con caché en memoria y localStorage (sin volver a llamar a /auth/me).
   */
  async getGeoPreferences(forceRefresh = false): Promise<UserGeoPreferences | null> {
    const user = this.authService.usuario();
    const userId = user?.id_usuario;
    if (!userId) return null;

    // Si /auth/me ya trae latitud/longitud, evitar la llamada a /usuarios/:id
    const fromSession = this.parseUserGeoPreferences(user);
    if (fromSession) {
      this.saveGeoPreferencesCache(fromSession, userId);
      return fromSession;
    }

    if (!forceRefresh && this.geoCache.has(userId)) {
      return this.geoCache.get(userId) ?? null;
    }

    const pending = this.geoInFlight.get(userId);
    if (pending) return pending;

    const request = (async () => {
      try {
        const res = await this.getUsuarioById(userId);
        const raw = res?.data ?? res;
        const parsed = this.parseUserGeoPreferences(raw);
        if (parsed) {
          this.saveGeoPreferencesCache(parsed, userId);
        } else {
          this.geoCache.set(userId, null);
        }
        return parsed;
      } catch {
        return null;
      } finally {
        this.geoInFlight.delete(userId);
      }
    })();

    this.geoInFlight.set(userId, request);
    return request;
  }

  /**
   * Obtiene los detalles de un usuario por su ID.
   * Endpoint: GET /api/v1/usuarios/{id}
   */
  async getUsuarioById(id: string): Promise<any> {
    try {
      return await firstValueFrom(
        this.http.get<any>(`${this.apiUrl}/usuarios/${id}`)
      );
    } catch (error) {
      console.error(`Error al obtener detalles del usuario ${id}:`, error);
      return null;
    }
  }

  /**
   * Actualiza los datos del perfil de un usuario.
   * Endpoint: PUT /api/v1/usuarios/{id}
   */
  async updateUsuario(id: string, datos: Partial<any>): Promise<any> {
    const result = await firstValueFrom(
      this.http.put<any>(`${this.apiUrl}/usuarios/${id}`, datos)
    );
    const updatedGeo = this.parseUserGeoPreferences(datos);
    if (updatedGeo) {
      this.saveGeoPreferencesCache(updatedGeo, id);
    } else {
      this.geoCache.delete(id);
    }
    return result;
  }

  /**
   * Actualiza la contraseña del usuario.
   * Endpoint: PUT /api/v1/usuarios/{id}/password
   */
  async updatePassword(id: string, telefono: string, passwordNuevo: string): Promise<any> {
    return await firstValueFrom(
      this.http.put<any>(`${this.apiUrl}/usuarios/${id}/password`, {
        password: passwordNuevo,
        telefono: telefono
      })
    );
  }

  private _mentionsCache = new Map<string, UsuarioMencion[]>();

  searchMentions(q: string): Observable<UsuarioMencion[]> {
    const cleanQuery = q.trim().toLowerCase();
    if (this._mentionsCache.has(cleanQuery)) {
      return of(this._mentionsCache.get(cleanQuery)!);
    }
    return this.http.get<UsuarioMencion[]>(`${this.apiUrl}/usuarios/menciones`, { params: { q } }).pipe(
      tap(users => this._mentionsCache.set(cleanQuery, users))
    );
  }
}
