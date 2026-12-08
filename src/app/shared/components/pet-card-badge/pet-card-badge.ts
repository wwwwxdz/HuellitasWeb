import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export type PetCardBadgeStatus = 'perdido' | 'encontrado' | 'adopcion' | string | number;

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
    '[attr.data-status]': 'normalizedStatus()',
  },
})
export class PetCardBadgeComponent {
  /**
   * Estado de la mascota:
   * Acepta 'perdido' | 'encontrado' | 'adopcion' (o valores numéricos de backend: 2=perdido, 1=encontrado, 5=adopcion)
   */
  readonly status = input.required<PetCardBadgeStatus>();

  /** Normaliza a uno de los 3 tipos soportados */
  readonly normalizedStatus = computed<'perdido' | 'encontrado' | 'adopcion'>(() => {
    const raw = String(this.status() ?? '').toLowerCase().trim();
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
    switch (this.normalizedStatus()) {
      case 'encontrado':
        return 'Encontrado';
      case 'adopcion':
        return 'En adopción';
      case 'perdido':
      default:
        return 'Perdido';
    }
  });
}

