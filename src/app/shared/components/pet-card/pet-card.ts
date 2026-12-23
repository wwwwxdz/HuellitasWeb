import { Component, input, output, computed, linkedSignal, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PetCardModel } from '../../../core/models/pet.model';
import { optimizeCloudinaryUrl } from '../../../core/utils/pet.utils';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { PetCardBadgeComponent, BadgeColor } from '../pet-card-badge/pet-card-badge';
import { ButtonComponent } from '../button/button';

@Component({
  selector: 'app-pet-card',
  imports: [PetCardBadgeComponent, ButtonComponent],
  templateUrl: './pet-card.html',
  styleUrl: './pet-card.scss',
  host: {
    class: 'pet-card',
    tabindex: '0',
    '(click)': 'onCardClick($event)',
    '(keydown.enter)': 'onCardClick($event)',
  },
})
export class PetCardComponent {
  private readonly router = inject(Router);
  private readonly analytics = inject(AnalyticsService);
  /** Mascota reportada en formato ligero (view=card) */
  readonly pet = input.required<PetCardModel>();

  /** Si la mascota se encuentra guardada en favoritos */
  readonly isSaved = input<boolean>(false);

  /** Evento emitido al hacer clic en guardar/favorito */
  readonly save = output<PetCardModel>();

  /** Evento emitido al hacer clic en compartir */
  readonly share = output<PetCardModel>();

  /** Índice activo del carrusel de fotos (se reinicia al cambiar de mascota) */
  readonly activeImageIndex = linkedSignal<number>(() => {
    this.pet();
    return 0;
  });

  private touchStartX = 0;

  /** Lista de imágenes disponibles (máximo 6, optimizadas para tarjeta) */
  readonly galleryImages = computed<string[]>(() => {
    const urls = (this.pet().imagenes || [])
      .filter(Boolean)
      .slice(0, 6)
      .map((u) => optimizeCloudinaryUrl(u, 600));
    return urls.length ? urls : ['/images/pet-placeholder.png'];
  });

  /** Cantidad dinámica de dots según las imágenes disponibles (oculto si solo hay 1) */
  readonly dots = computed<number[]>(() => {
    const count = this.galleryImages().length;
    if (count <= 1) return [];
    return Array.from({ length: count }, (_, i) => i);
  });

  /** Especie capitalizada (ej. "Gato", "Perro") */
  readonly speciesLabel = computed<string>(() => {
    const raw = (this.pet().tipo || 'Mascota').trim();
    return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  });

  /** Tipo de sexo: 'hembra' | 'macho' (mock 'macho' por defecto si no viene dato) */
  readonly gender = computed<'hembra' | 'macho'>(() => {
    const raw = (this.pet().sexo || '').toLowerCase();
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

  /** Texto de recompensa si el reporte ofrece recompensa (no aplica en encontrados ni adopciones) */
  readonly rewardText = computed<string | null>(() => {
    const p = this.pet();
    if (p.estado === 1 || p.estado === 5) return null;
    const hasReward =
      Boolean(p.recompensa) ||
      (typeof p.monto_recompensa === 'number' && p.monto_recompensa > 0);
    if (!hasReward) return null;
    const amount = p.monto_recompensa ?? 0;
    return `Recompensa: S/.${amount}`;
  });

  /** Badge de condición para mascotas encontradas (estado === 1) */
  readonly condicionBadge = computed<{ label: string; color: BadgeColor } | null>(() => {
    const p = this.pet();
    if (p.estado !== 1) return null;

    const raw = (p.condicion_encontrado ?? p.caracteristicas?.condicion_encontrado ?? '')
      .toLowerCase()
      .trim();

    switch (raw) {
      case 'deambulando':
        return { label: 'Deambulando', color: 'blue' };
      case 'abandonado':
        return { label: 'Abandonado', color: 'warning' };
      case 'en_riesgo':
        return { label: 'En riesgo', color: 'danger' };
      case 'no_identificado':
        return { label: 'No identificado', color: 'gray' };
      case 'fallecido':
        return { label: 'Fallecido', color: 'gray' };
      default:
        return null;
    }
  });

  /** Navegar al detalle del reporte al hacer clic en la tarjeta */
  onCardClick(event: Event): void {
    if (event.defaultPrevented) return;
    const id = this.pet().id_reporte_mascota;
    if (!id) return;
    this.router.navigate(['/reports', id]);
  }

  /** Seleccionar imagen desde los dots */
  onSelectDot(index: number, event: MouseEvent): void {
    event.stopPropagation();
    if (index >= 0 && index < this.galleryImages().length) {
      this.activeImageIndex.set(index);
    }
  }

  /** Navegar a la imagen anterior o siguiente del carrusel */
  onStepImage(delta: -1 | 1, event: Event): void {
    event.stopPropagation();
    const total = this.galleryImages().length;
    if (total <= 1) return;
    this.activeImageIndex.update((idx) => (idx + delta + total) % total);
  }

  /** Inicio de gesto táctil para swipe en el carrusel */
  onTouchStart(event: TouchEvent): void {
    this.touchStartX = event.changedTouches[0]?.clientX ?? 0;
  }

  /** Fin de gesto táctil para cambiar de imagen si hubo desplazamiento */
  onTouchEnd(event: TouchEvent): void {
    if (this.galleryImages().length <= 1) return;
    const endX = event.changedTouches[0]?.clientX ?? 0;
    const diff = this.touchStartX - endX;
    if (Math.abs(diff) > 35) {
      event.stopPropagation();
      this.onStepImage(diff > 0 ? 1 : -1, event);
    }
  }

  /** Alternar estado de guardado */
  onToggleSave(event: MouseEvent): void {
    event.stopPropagation();
    const p = this.pet();
    this.analytics.capture('pet_card_saved_toggled', {
      report_id: p.id_reporte_mascota,
      estado: p.estado,
      will_save: !this.isSaved(),
    });
    this.save.emit(p);
  }

  /** Compartir ficha de la mascota */
  async onShare(event: MouseEvent): Promise<void> {
    event.stopPropagation();
    const p = this.pet();
    this.analytics.capture('pet_card_shared', {
      report_id: p.id_reporte_mascota,
      estado: p.estado,
    });
    const isAdoption = p.estado === 5;
    const estado = isAdoption ? 'En adopción' : p.estado === 1 ? 'Encontrado' : 'Perdido';
    const title = `${estado}: ${p.nombre}`;
    const text = isAdoption
      ? `Conoce a ${p.nombre} en adopción en ${this.location()}`
      : `Ayúdanos a encontrar a ${p.nombre} en ${this.location()}`;
    const url = window.location.origin + `/reports/${p.id_reporte_mascota}`;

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
