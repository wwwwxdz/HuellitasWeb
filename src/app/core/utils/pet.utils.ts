export type PetStatusKey = 'encontrado' | 'perdido' | 'avistado' | 'reunido';

export interface PetStatusMeta {
  key: PetStatusKey;
  label: string;
}

const PET_STATUS_MAP: Record<number, PetStatusMeta> = {
  1: { key: 'encontrado', label: 'Encontrado' },
  2: { key: 'perdido', label: 'Perdido' },
  3: { key: 'avistado', label: 'Avistado' },
  4: { key: 'reunido', label: 'Reunido' },
};

/** Devuelve la clave CSS y etiqueta legible para un código de estado de reporte */
export function getPetStatusMeta(estado: number | undefined | null): PetStatusMeta {
  if (estado !== undefined && estado !== null && PET_STATUS_MAP[estado]) {
    return PET_STATUS_MAP[estado];
  }
  return { key: 'encontrado', label: 'Encontrado' };
}

/**
 * Limpia y acorta una cadena de dirección (elimina "Perú" y códigos postales numéricos).
 */
export function formatLocation(
  loc: string | undefined | null,
  maxParts = 3,
): string {
  if (!loc) return '';

  const cleanedParts = loc
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    .filter((p) => {
      const lower = p.toLowerCase();
      if (lower === 'perú' || lower === 'peru') return false;
      if (/^\d+$/.test(lower)) return false;
      return true;
    });

  return cleanedParts.length > maxParts
    ? cleanedParts.slice(0, maxParts).join(', ')
    : cleanedParts.join(', ');
}

/**
 * Inyecta transformaciones de optimización en URLs de Cloudinary (`f_auto,q_auto:good[,w_N,c_limit]`)
 * para entregar WebP/AVIF liviano y ahorrar ancho de banda. Es idempotente y segura con URLs externas o locales.
 */
export function optimizeCloudinaryUrl(
  url: string | undefined | null,
  width?: number,
): string {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }

  const marker = '/image/upload/';
  const idx = url.indexOf(marker);
  const afterMarker = url.slice(idx + marker.length);

  // Evitar duplicar transformaciones si la URL ya está optimizada
  if (afterMarker.startsWith('f_auto') || afterMarker.startsWith('q_auto')) {
    return url;
  }

  const transforms = width
    ? `f_auto,q_auto:good,w_${Math.round(width)},c_limit`
    : 'f_auto,q_auto:good';

  return `${url.slice(0, idx + marker.length)}${transforms}/${afterMarker}`;
}

/** Devuelve la foto de perfil optimizada o un avatar generado por iniciales */
export function getAvatarUrl(
  nombre: string | undefined | null,
  foto?: string | null,
  size = 64,
): string {
  if (foto) return optimizeCloudinaryUrl(foto, size * 2);
  const safeName = encodeURIComponent(nombre || 'U');
  return `https://ui-avatars.com/api/?name=${safeName}&background=546600&color=fff&size=${size}`;
}

/** Atajo en campos de email: convierte espacio en '@' si aún no existe */
export function handleEmailSpaceKey(
  event: KeyboardEvent,
  currentEmail: string,
): string | null {
  if (event.key !== ' ') return null;
  event.preventDefault();
  return currentEmail.includes('@') ? currentEmail : `${currentEmail}@`;
}
