import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export type PetCardBadgeStatus =
  | 'perdido'
  | 'encontrado'
  | 'adopcion'
  | 'reunido'
  | 'adoptado'
  | 'blog'
  | string
  | number;
export type BadgeColor = 'brand' | 'danger' | 'warning' | 'blue' | 'success' | 'gray';
export type BadgeVariant = 'filled' | 'tint';

@Component({
  selector: 'app-pet-card-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pet-card-badge.html',
  styleUrl: './pet-card-badge.scss',
  host: {
    'class': 'pet-card-badge',
    '[attr.data-status]': 'normalizedStatus()',
    '[attr.data-color]': 'resolvedColor()',
    '[attr.data-variant]': 'variant()',
  },
})
export class PetCardBadgeComponent {
  /** Estado opcional (retrocompatible con 2=perdido, 1=encontrado, 5=adopcion) */
  readonly status = input<PetCardBadgeStatus | null>(null);

  /** Color explícito opcional (anula el color por defecto del status) */
  readonly color = input<BadgeColor | null>(null);

  /** Variante visual: 'filled' (fondo sólido) | 'tint' (fondo neutro con texto de color) */
  readonly variant = input<BadgeVariant>('filled');

  /** Etiqueta personalizada opcional */
  readonly customLabel = input<string | null>(null);

  /** Normaliza el estado si se pasa */
  readonly normalizedStatus = computed<
    'perdido' | 'encontrado' | 'adopcion' | 'reunido' | 'adoptado' | 'blog' | null
  >(() => {
    if (this.status() === null || this.status() === undefined) return null;
    
    const raw = String(this.status()).toLowerCase().trim();
    if (raw === 'blog') return 'blog';
    if (raw === '1' || raw === 'encontrado' || raw === 'encontrada') return 'encontrado';
    if (raw === '4' || raw === 'reunido' || raw === 'reunida') return 'reunido';
    if (raw === '5' || raw === 'adopcion' || raw === 'adopción' || raw === 'adopt') return 'adopcion';
    if (raw === '6' || raw === 'adoptado' || raw === 'adoptada') return 'adoptado';
    return 'perdido';
  });

  /** Resuelve el color final (prioriza input [color] y usa [status] como fallback) */
readonly resolvedColor = computed<BadgeColor>(() => {
    const explicitColor = this.color();
    if (explicitColor) return explicitColor;

    switch (this.normalizedStatus()) {
      case 'encontrado':
        return 'warning';
      case 'reunido':
      case 'adoptado':
        return 'success';
      case 'blog':
        return 'brand';
      case 'adopcion':
        return 'blue';
      case 'perdido':
      default:
        return 'danger';
    }
  });
  /** Etiqueta de texto */
  readonly label = computed<string>(() => {
    const custom = this.customLabel();
    if (custom) return custom;

    switch (this.normalizedStatus()) {
      case 'encontrado':
        return 'Encontrado';
      case 'reunido':
        return 'Reunido';
      case 'adopcion':
        return 'En adopción';
      case 'adoptado':
        return 'Adoptado';
      case 'blog':
        return 'Blog';
      case 'perdido':
        return 'Perdido';
      default:
        return '';
    }
  });
}