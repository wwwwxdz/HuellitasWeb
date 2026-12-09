import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export type PetCardBadgeStatus = 'perdido' | 'encontrado' | 'adopcion' | 'blog' | string | number;

@Component({
  selector: 'app-pet-card-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pet-card-badge.html',
  styleUrl: './pet-card-badge.scss',
  host: {
    'class': 'pet-card-badge',
    '[class.pet-card-badge--perdido]': 'normalizedStatus() === "perdido"',
    '[class.pet-card-badge--encontrado]': 'normalizedStatus() === "encontrado"',
    '[class.pet-card-badge--adopcion]': 'normalizedStatus() === "adopcion"',
    '[class.pet-card-badge--blog]': 'normalizedStatus() === "blog"',
    '[attr.data-status]': 'normalizedStatus()',
  },
})
export class PetCardBadgeComponent {
  /**
   * Estado de la mascota:
   * Acepta 'perdido' | 'encontrado' | 'adopcion' | 'blog' (o valores numéricos de backend: 2=perdido, 1=encontrado, 5=adopcion)
   */
  readonly status = input.required<PetCardBadgeStatus>();

  /** Etiqueta personalizada opcional (por ejemplo, categoría en tarjetas de blog) */
  readonly customLabel = input<string | null>(null);

  /** Normaliza a uno de los tipos soportados */
  readonly normalizedStatus = computed<'perdido' | 'encontrado' | 'adopcion' | 'blog'>(() => {
    const raw = String(this.status() ?? '').toLowerCase().trim();
    if (raw === 'blog') {
      return 'blog';
    }
    if (raw === '1' || raw === 'encontrado' || raw === 'encontrada') {
      return 'encontrado';
    }
    if (raw === '5' || raw === 'adopcion' || raw === 'adopción' || raw === 'adopt') {
      return 'adopcion';
    }
    return 'perdido';
  });

  /** Etiqueta de texto */
  readonly label = computed<string>(() => {
    const custom = this.customLabel();
    if (custom) return custom;

    switch (this.normalizedStatus()) {
      case 'encontrado':
        return 'Encontrado';
      case 'adopcion':
        return 'En adopción';
      case 'blog':
        return 'Blog';
      case 'perdido':
      default:
        return 'Perdido';
    }
  });
}

