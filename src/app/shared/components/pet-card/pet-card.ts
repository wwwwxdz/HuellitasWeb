import { Component, input, output, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PetReport } from '../../../core/models/pet.model';
import { PetCardBadgeComponent } from '../pet-card-badge/pet-card-badge';
import { ButtonComponent } from '../button/button';

@Component({
  selector: 'app-pet-card',
  imports: [CommonModule, PetCardBadgeComponent, ButtonComponent],
  templateUrl: './pet-card.html',
  styleUrl: './pet-card.scss',
  host: {
    class: 'pet-card',
  },
})
export class PetCardComponent {
  /** Mascota reportada con sus datos completos */
  readonly pet = input.required<PetReport>();

  /** Si la mascota se encuentra guardada en favoritos */
  readonly isSaved = input<boolean>(false);

  /** Evento emitido al hacer clic en guardar/favorito */
  readonly save = output<PetReport>();

  /** Evento emitido al hacer clic en compartir */
  readonly share = output<PetReport>();

  /** Índice activo del carrusel de fotos de la tarjeta */
  readonly activeImageIndex = signal<number>(0);

  /** Lista de imágenes disponibles (máximo 6 dots) */
  readonly galleryImages = computed<string[]>(() => {
    const p = this.pet();
    const urls: string[] = [];
    if (p.imagen_principal?.url) urls.push(p.imagen_principal.url);
    if (p.imagenes?.length) {
      for (const img of p.imagenes) {
        if (img.url && !urls.includes(img.url)) urls.push(img.url);
      }
    }
    return urls.length ? urls.slice(0, 6) : ['/images/pet-placeholder.png'];
  });

  /** Cantidad visual de dots (hasta 6) */
  readonly dots = computed<number[]>(() => {
    const count = Math.min(Math.max(this.galleryImages().length, 6), 6);
    return Array.from({ length: count }, (_, i) => i);
  });

  /** Especie capitalizada (ej. "Gato", "Perro") */
  readonly speciesLabel = computed<string>(() => {
    const raw = (this.pet().tipo || 'Mascota').trim();
    return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  });

  /** Tipo de sexo: 'hembra' | 'macho' (mock 'macho' por defecto si no viene dato) */
  readonly gender = computed<'hembra' | 'macho'>(() => {
    const raw = (this.pet().caracteristicas?.['sexo'] || '').toLowerCase();
    if (raw.includes('hembra') || raw.includes('female') || raw === 'h') return 'hembra';
    return 'macho';
  });

  /** URL del icono SVG de especie (gato o perro) */
  readonly speciesIcon = computed<string>(() => {
    const tipo = (this.pet().tipo || '').toLowerCase();
    if (tipo.includes('gato') || tipo.includes('cat')) return '/icons/gatoIcon.svg';
    if (tipo.includes('perro') || tipo.includes('dog')) return '/icons/perroIcon.svg';
    return '/icons/HuellaIcon.svg';
  });

  /** Información del icono SVG de género */
  readonly genderIcon = computed<{ url: string; alt: string; label: string }>(() => {
    if (this.gender() === 'hembra') {
      return { url: '/icons/hembra.svg', alt: 'Hembra', label: 'Hembra' };
    }
    return { url: '/icons/machoIcon.svg', alt: 'Macho', label: 'Macho' };
  });

  /** Fecha formateada tipo "Publ. Ayer a las 4:29 pm" */
  readonly formattedDate = computed<string>(() => {
    const raw = this.pet().creado_en;
    if (!raw) return 'Publ. Reciente';
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return 'Publ. Reciente';

    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const diffDays = Math.round((startToday - startTarget) / 86_400_000);

    const timeStr = date
      .toLocaleTimeString('es-PE', { hour: 'numeric', minute: '2-digit', hour12: true })
      .replace('a. m.', 'am')
      .replace('p. m.', 'pm');

    if (diffDays === 0) return `Publ. Hoy a las ${timeStr}`;
    if (diffDays === 1) return `Publ. Ayer a las ${timeStr}`;

    const dayStr = date.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
    return `Publ. ${dayStr}, ${timeStr}`;
  });

  /** Ubicación concatenada */
  readonly location = computed<string>(() => {
    const p = this.pet();
    const parts = [p.distrito || p.ubicacion, p.departamento].filter(Boolean);
    return parts.length ? parts.join(', ') : 'Perú';
  });

  /** URL de la imagen activa */
  readonly imageUrl = computed<string>(() => {
    const imgs = this.galleryImages();
    const idx = this.activeImageIndex();
    return imgs[idx] || imgs[0] || '/images/pet-placeholder.png';
  });

  /** Texto de recompensa si el reporte ofrece recompensa */
  readonly rewardText = computed<string | null>(() => {
    const p = this.pet();
    const hasReward =
      Boolean(p.recompensa || p.caracteristicas?.recompensa) ||
      (typeof p.monto_recompensa === 'number' && p.monto_recompensa > 0);
    if (!hasReward) return null;
    const amount = p.monto_recompensa ?? 0;
    return `Recompensa: S/.${amount}`;
  });

  /** Seleccionar imagen desde los dots */
  onSelectDot(index: number, event: MouseEvent): void {
    event.stopPropagation();
    if (index < this.galleryImages().length) {
      this.activeImageIndex.set(index);
    }
  }

  /** Alternar estado de guardado */
  onToggleSave(event: MouseEvent): void {
    event.stopPropagation();
    this.save.emit(this.pet());
  }

  /** Compartir ficha de la mascota */
  async onShare(event: MouseEvent): Promise<void> {
    event.stopPropagation();
    const p = this.pet();
    const estado = p.estado === 1 ? 'Encontrado' : 'Perdido';
    const title = `${estado}: ${p.nombre}`;
    const text = `Ayúdanos a encontrar a ${p.nombre} en ${this.location()}`;
    const url = window.location.origin + `/pets/${p.id_reporte_mascota}`;

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch {
        // Cancelado por el usuario
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
    }
    this.share.emit(p);
  }
}
