import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ConfigService } from './config.service';

export interface CoincidenciaIA {
  id_reporte_mascota: string;
  id_imagen_mascota: string;
  url_imagen: string;
  nombre_mascota: string;
  estado: number;
  id_especie: string;
  departamento: string;
  distrito: string;
  distancia_km?: number | null;
  coseno: number;
  similitud_pct: number;
  vlm_probabilidad?: number | null;
  vlm_face_match?: number | null;
  vlm_coat_match?: number | null;
  vlm_veredicto?: string;
  vlm_razon?: string;
}

export interface CompararMascotaResponse {
  id_intento: string;
  modelo: string;
  dimension: number;
  elapsed_ms: number;
  vlm_usado: boolean;
  intentos_usados: number;
  intentos_maximos: number;
  coincidencias: CoincidenciaIA[];
}

export interface CuotaIA {
  id_limite_comparacion: string;
  id_usuario: string;
  intentos_usados: number;
  intentos_maximos: number;
  actualizado_en: string;
}

export interface CompararIAFiltros {
  id_especie?: string;
  estados?: number[];
  limite?: number;
  umbral_similitud?: number;
  usar_vlm?: boolean;
  modelo?: string;
}

@Injectable({
  providedIn: 'root',
})
export class IAService {
  private readonly http = inject(HttpClient);
  private readonly configService = inject(ConfigService);

  private get apiUrl(): string {
    return this.configService.apiUrl();
  }

  async compararPorArchivo(
    file: File,
    filtros: CompararIAFiltros = {},
  ): Promise<CompararMascotaResponse> {
    const form = new FormData();
    form.append('image', file);
    if (filtros.id_especie) form.append('id_especie', filtros.id_especie);
    if (filtros.estados && filtros.estados.length > 0) {
      form.append('estados', filtros.estados.join(','));
    }
    if (filtros.limite) form.append('limite', String(filtros.limite));
    if (filtros.umbral_similitud) {
      form.append('umbral_similitud', String(filtros.umbral_similitud));
    }
    if (filtros.usar_vlm) form.append('usar_vlm', 'true');
    if (filtros.modelo) form.append('modelo', filtros.modelo);

    return firstValueFrom(
      this.http.post<CompararMascotaResponse>(`${this.apiUrl}/ia/comparar`, form),
    );
  }

  async compararPorUrl(
    imageUrl: string,
    filtros: CompararIAFiltros = {},
  ): Promise<CompararMascotaResponse> {
    return firstValueFrom(
      this.http.post<CompararMascotaResponse>(`${this.apiUrl}/ia/comparar`, {
        image_url: imageUrl,
        id_especie: filtros.id_especie || null,
        estados: filtros.estados && filtros.estados.length > 0 ? filtros.estados : null,
        limite: filtros.limite || 10,
        umbral_similitud: filtros.umbral_similitud || 0.30,
        usar_vlm: !!filtros.usar_vlm,
        modelo: filtros.modelo || '',
      }),
    );
  }

  async getCuota(): Promise<CuotaIA> {
    return firstValueFrom(this.http.get<CuotaIA>(`${this.apiUrl}/ia/cuota`));
  }

  async getHistorial(limit = 10): Promise<unknown[]> {
    const params = new HttpParams().set('limit', String(limit));
    return firstValueFrom(this.http.get<unknown[]>(`${this.apiUrl}/ia/historial`, { params }));
  }
}
