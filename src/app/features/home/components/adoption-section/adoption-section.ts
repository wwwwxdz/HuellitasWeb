import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PetCardModel } from '../../../../core/models/pet.model';
import { PetsCarouselComponent } from '../../../../shared/components/pets-carousel/pets-carousel';
import { ScrollRevealDirective } from '../../../../shared/directives/scroll-reveal.directive';

@Component({
  selector: 'app-adoption-section',
  standalone: true,
  imports: [CommonModule, PetsCarouselComponent, ScrollRevealDirective],
  templateUrl: './adoption-section.html',
  styleUrl: './adoption-section.scss',
})
export class AdoptionSectionComponent {
  /** Mascotas en adopción para el carrusel (estado 5 = En adopción) */
  readonly adoptionPets = signal<PetCardModel[]>([
    {
      id_reporte_mascota: 'adopt-1',
      nombre: 'Genaro',
      tipo: 'gato',
      estado: 5,
      sexo: 'macho',
      ubicacion: 'Nvo. Chimbote.',
      departamento: '',
      distrito: 'Nvo. Chimbote.',
      creado_en: new Date(Date.now() - 86_400_000).toISOString(),
      recompensa: false,
      monto_recompensa: 0,
      imagenes: ['/images/pet-cat.png'],
    },
    {
      id_reporte_mascota: 'adopt-2',
      nombre: 'Mascota en adopción',
      tipo: 'gato',
      estado: 5,
      sexo: 'macho',
      ubicacion: 'Nvo. Chimbote.',
      departamento: '',
      distrito: 'Nvo. Chimbote.',
      creado_en: new Date(Date.now() - 86_400_000).toISOString(),
      recompensa: false,
      monto_recompensa: 0,
      imagenes: ['/images/lost-luna.png'],
    },
    {
      id_reporte_mascota: 'adopt-3',
      nombre: '3 mascotas en adopción',
      tipo: 'gato',
      estado: 5,
      sexo: 'macho',
      ubicacion: 'Nvo. Chimbote.',
      departamento: '',
      distrito: 'Nvo. Chimbote.',
      creado_en: new Date(Date.now() - 86_400_000).toISOString(),
      recompensa: false,
      monto_recompensa: 0,
      imagenes: ['/images/lost-mia.png'],
    },
    {
      id_reporte_mascota: 'adopt-4',
      nombre: 'Genaro',
      tipo: 'gato',
      estado: 5,
      sexo: 'macho',
      ubicacion: 'Nvo. Chimbote.',
      departamento: '',
      distrito: 'Nvo. Chimbote.',
      creado_en: new Date(Date.now() - 86_400_000).toISOString(),
      recompensa: false,
      monto_recompensa: 0,
      imagenes: ['/images/luna-cat.png'],
    },
    {
      id_reporte_mascota: 'adopt-5',
      nombre: 'Manchas',
      tipo: 'perro',
      estado: 5,
      sexo: 'macho',
      ubicacion: 'Nvo. Chimbote.',
      departamento: '',
      distrito: 'Nvo. Chimbote.',
      creado_en: new Date(Date.now() - 86_400_000).toISOString(),
      recompensa: false,
      monto_recompensa: 0,
      imagenes: ['/images/adopt/golden.png'],
    },
    {
      id_reporte_mascota: 'adopt-6',
      nombre: 'Bruno',
      tipo: 'perro',
      estado: 5,
      sexo: 'macho',
      ubicacion: 'Nvo. Chimbote.',
      departamento: '',
      distrito: 'Nvo. Chimbote.',
      creado_en: new Date(Date.now() - 86_400_000).toISOString(),
      recompensa: false,
      monto_recompensa: 0,
      imagenes: ['/images/adopt/bruno.png'],
    },
  ]);

  readonly savedPetIds = signal<Set<string>>(new Set());

  toggleSave(pet: PetCardModel): void {
    const current = new Set(this.savedPetIds());
    if (current.has(pet.id_reporte_mascota)) {
      current.delete(pet.id_reporte_mascota);
    } else {
      current.add(pet.id_reporte_mascota);
    }
    this.savedPetIds.set(current);
  }
}
