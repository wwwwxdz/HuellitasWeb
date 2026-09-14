import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './badge.html',
  styleUrl: './badge.scss'
})
export class BadgeComponent {
  status = input.required<number | string>();
  icon = input<string | null>(null);

  private readonly ESTADOS: Record<string, { label: string; class: string; defaultIcon: string }> = {
    '1': { label: 'Encontrado', class: 'status-encontrado', defaultIcon: 'check_circle' },
    '2': { label: 'Perdido', class: 'status-perdido', defaultIcon: 'error' },
    '3': { label: 'Avistado', class: 'status-avistado', defaultIcon: 'visibility' },
    '4': { label: 'Reunido', class: 'status-reunido', defaultIcon: 'task_alt' },
    '5': { label: 'Adopción', class: 'status-adopcion', defaultIcon: 'favorite' },
    'encontrado': { label: 'Encontrado', class: 'status-encontrado', defaultIcon: 'check_circle' },
    'encontrados': { label: 'Encontrado', class: 'status-encontrado', defaultIcon: 'check_circle' },
    'perdido': { label: 'Perdido', class: 'status-perdido', defaultIcon: 'error' },
    'perdidos': { label: 'Perdido', class: 'status-perdido', defaultIcon: 'error' },
    'avistado': { label: 'Avistado', class: 'status-avistado', defaultIcon: 'visibility' },
    'avistados': { label: 'Avistado', class: 'status-avistado', defaultIcon: 'visibility' },
    'reunido': { label: 'Reunido', class: 'status-reunido', defaultIcon: 'task_alt' },
    'reunidos': { label: 'Reunido', class: 'status-reunido', defaultIcon: 'task_alt' },
    'adopcion': { label: 'En adopción', class: 'status-adopcion', defaultIcon: 'favorite' },
    'adopción': { label: 'En adopción', class: 'status-adopcion', defaultIcon: 'favorite' },
    'pendiente': { label: 'Pendiente', class: 'status-avistado', defaultIcon: 'schedule' },
    'aceptado': { label: 'Aceptado', class: 'status-encontrado', defaultIcon: 'check_circle' },
    'rechazado': { label: 'Rechazado', class: 'status-perdido', defaultIcon: 'cancel' },
    'verificacion': { label: 'Verificación Requerida', class: 'status-verificacion', defaultIcon: 'mark_email_read' },
    'verificación': { label: 'Verificación Requerida', class: 'status-verificacion', defaultIcon: 'mark_email_read' },
    'verificacion_requerida': { label: 'Verificación Requerida', class: 'status-verificacion', defaultIcon: 'mark_email_read' }
  };

  label = computed(() => {
    const s = String(this.status()).toLowerCase().trim();
    return this.ESTADOS[s]?.label ?? this.status();
  });

  cssClass = computed(() => {
    const s = String(this.status()).toLowerCase().trim();
    return this.ESTADOS[s]?.class ?? 'status-default';
  });

  activeIcon = computed(() => {
    if (this.icon()) return this.icon();
    const s = String(this.status()).toLowerCase().trim();
    return this.ESTADOS[s]?.defaultIcon ?? null;
  });
}
