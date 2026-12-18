import { Component, input, output, computed } from '@angular/core';
import { PetCardModel, PetReport } from '../../../core/models/pet.model';
import { formatLocation, getPetStatusMeta } from '../../../core/utils/pet.utils';

@Component({
  selector: 'app-mini-pet-card',
  standalone: true,
  imports: [],
  templateUrl: './mini-pet-card.component.html',
  styleUrl: './mini-pet-card.component.scss',
})
export class MiniPetCardComponent {
  pet = input.required<PetCardModel | PetReport>();
  clicked = output<string>();

  onClick(): void {
    this.clicked.emit(this.pet().id_reporte_mascota);
  }

  imageUrl = computed(() => {
    const p = this.pet();
    if ('imagenes' in p && Array.isArray(p.imagenes) && p.imagenes.length > 0) {
      const first = p.imagenes[0];
      if (typeof first === 'string' && first) return first;
      if (typeof first === 'object' && first?.url) return first.url;
    }
    if ('imagen_principal' in p && p.imagen_principal?.url) {
      return p.imagen_principal.url;
    }
    return '/images/pet-max.png';
  });

  private readonly statusMeta = computed(() => getPetStatusMeta(this.pet().estado));
  statusClass = computed(() => this.statusMeta().key);
  statusLabel = computed(() => this.statusMeta().label);

  speciesOrBreed = computed(() => {
    const p = this.pet();
    if ('raza' in p && p.raza) return p.raza;
    if (p.tipo) return p.tipo.charAt(0).toUpperCase() + p.tipo.slice(1).toLowerCase();
    return 'Sin especificar';
  });

  hasReward = computed(() => {
    const p = this.pet();
    if (p.recompensa) return true;
    if ('caracteristicas' in p && p.caracteristicas && 'recompensa' in p.caracteristicas) {
      return Boolean(p.caracteristicas.recompensa);
    }
    return false;
  });

  rewardAmount = computed(() => {
    const p = this.pet();
    return p.monto_recompensa ?? 0;
  });

  formattedLocation = computed(() => {
    const p = this.pet();
    const formatted = formatLocation(p.ubicacion, 2);
    return formatted || [p.distrito, p.departamento].filter(Boolean).join(', ');
  });
}
