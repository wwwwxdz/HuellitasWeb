import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PetReport } from '../../../core/models/pet.model';
import { PetCardBadgeComponent } from '../pet-card-badge/pet-card-badge';

@Component({
  selector: 'app-pet-card',
  standalone: true,
  imports: [CommonModule, PetCardBadgeComponent],
  templateUrl: './pet-card.html',
  styleUrl: './pet-card.scss',
  host: {
    'class': 'pet-card',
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

  /** Código formateado `#PE-00000` */
  readonly reportCode = computed<string>(() => {
    const id = this.pet().id_reporte_mascota || '';
    const num = id.replace(/\D/g, '').slice(-5).padStart(5, '0');
    return `#PE-${num}`;
  });

  /** Tipo de sexo: 'hembra' | 'macho' | null */
  readonly gender = computed<'hembra' | 'macho' | null>(() => {
    const raw = (this.pet().caracteristicas?.['sexo'] || '').toLowerCase();
    if (raw.includes('hembra') || raw.includes('female') || raw === 'h') return 'hembra';
    if (raw.includes('macho') || raw.includes('male') || raw === 'm') return 'macho';
    return null;
  });

  /** Información del icono SVG de género (hembra listo, macho preparado para cuando se añada) */
  readonly genderIcon = computed<{ url: string; alt: string } | null>(() => {
    const g = this.gender();
    if (g === 'hembra') {
      return { url: '/icons/hembra.svg', alt: 'Hembra' };
    }
    if (g === 'macho') {
      return { url: '/icons/macho.svg', alt: 'Macho' };
    }
    return null;
  });

  /** Ubicación concatenada */
  readonly location = computed<string>(() => {
    const p = this.pet();
    const parts = [p.distrito || p.ubicacion, p.departamento].filter(Boolean);
    return parts.length ? parts.join(', ') : 'Perú';
  });

  /** URL de la imagen principal */
  readonly imageUrl = computed<string>(() => {
    return this.pet().imagen_principal?.url || '/images/pet-placeholder.png';
  });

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
