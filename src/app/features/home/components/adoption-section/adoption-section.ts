import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PetReport } from '../../../../core/models/pet.model';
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
  readonly adoptionPets = signal<PetReport[]>([
    {
      id_reporte_mascota: 'adopt-1',
      nombre: 'Genaro',
      tipo: 'gato',
      raza: 'Mestizo',
      estado: 1,
      ubicacion: 'Nvo. Chimbote.',
      departamento: '',
      provincia: 'Santa',
      distrito: 'Nvo. Chimbote.',
      latitud: -9.124,
      longitud: -78.532,
      creado_en: new Date(Date.now() - 86_400_000).toISOString(),
      imagen_principal: {
        id_imagen_mascota: 'adopt-img-1',
        id_reporte_mascota: 'adopt-1',
        url: '/images/pet-cat.png',
        es_principal: true,
        creado_en: new Date().toISOString(),
      },
      usuario: { id_usuario: 'usr-a1', nombre: 'Refugio Huellitas', foto_perfil: '/images/avatar-maria.png' },
      caracteristicas: { sexo: 'Macho' },
      total_likes: 18,
      total_comentarios: 4,
      liked_por_usuario: false,
    },
    {
      id_reporte_mascota: 'adopt-2',
      nombre: 'Mascota en adopción',
      tipo: 'gato',
      raza: 'Mestizo',
      estado: 5,
      ubicacion: 'Nvo. Chimbote.',
      departamento: '',
      provincia: 'Santa',
      distrito: 'Nvo. Chimbote.',
      latitud: -9.125,
      longitud: -78.529,
      creado_en: new Date(Date.now() - 86_400_000).toISOString(),
      imagen_principal: {
        id_imagen_mascota: 'adopt-img-2',
        id_reporte_mascota: 'adopt-2',
        url: '/images/lost-luna.png',
        es_principal: true,
        creado_en: new Date().toISOString(),
      },
      usuario: { id_usuario: 'usr-a2', nombre: 'Lucía Gómez', foto_perfil: '/images/avatar-lucia.png' },
      caracteristicas: { sexo: 'Macho' },
      total_likes: 12,
      total_comentarios: 2,
      liked_por_usuario: false,
    },
    {
      id_reporte_mascota: 'adopt-3',
      nombre: '3 mascotas en adopción',
      tipo: 'gato',
      raza: 'Mestizo',
      estado: 5,
      ubicacion: 'Nvo. Chimbote.',
      departamento: '',
      provincia: 'Santa',
      distrito: 'Nvo. Chimbote.',
      latitud: -9.128,
      longitud: -78.526,
      creado_en: new Date(Date.now() - 86_400_000).toISOString(),
      imagen_principal: {
        id_imagen_mascota: 'adopt-img-3',
        id_reporte_mascota: 'adopt-3',
        url: '/images/lost-mia.png',
        es_principal: true,
        creado_en: new Date().toISOString(),
      },
      usuario: { id_usuario: 'usr-a3', nombre: 'Hogar Temporal', foto_perfil: '/images/avatar-carlos.png' },
      caracteristicas: { sexo: 'Macho' },
      total_likes: 22,
      total_comentarios: 6,
      liked_por_usuario: false,
    },
    {
      id_reporte_mascota: 'adopt-4',
      nombre: 'Genaro',
      tipo: 'gato',
      raza: 'Mestizo',
      estado: 5,
      ubicacion: 'Nvo. Chimbote.',
      departamento: '',
      provincia: 'Santa',
      distrito: 'Nvo. Chimbote.',
      latitud: -9.13,
      longitud: -78.53,
      creado_en: new Date(Date.now() - 86_400_000).toISOString(),
      imagen_principal: {
        id_imagen_mascota: 'adopt-img-4',
        id_reporte_mascota: 'adopt-4',
        url: '/images/luna-cat.png',
        es_principal: true,
        creado_en: new Date().toISOString(),
      },
      usuario: { id_usuario: 'usr-a1', nombre: 'Refugio Huellitas', foto_perfil: '/images/avatar-maria.png' },
      caracteristicas: { sexo: 'Macho' },
      total_likes: 15,
      total_comentarios: 3,
      liked_por_usuario: false,
    },
    {
      id_reporte_mascota: 'adopt-5',
      nombre: 'Manchas',
      tipo: 'perro',
      raza: 'Golden Retriever',
      estado: 5,
      ubicacion: 'Nvo. Chimbote.',
      departamento: '',
      provincia: 'Santa',
      distrito: 'Nvo. Chimbote.',
      latitud: -9.126,
      longitud: -78.524,
      creado_en: new Date(Date.now() - 86_400_000).toISOString(),
      imagen_principal: {
        id_imagen_mascota: 'adopt-img-5',
        id_reporte_mascota: 'adopt-5',
        url: '/images/adopt/golden.png',
        es_principal: true,
        creado_en: new Date().toISOString(),
      },
      usuario: { id_usuario: 'usr-a2', nombre: 'Refugio Central', foto_perfil: '/images/avatar-lucia.png' },
      caracteristicas: { sexo: 'Macho' },
      total_likes: 27,
      total_comentarios: 5,
      liked_por_usuario: false,
    },
    {
      id_reporte_mascota: 'adopt-6',
      nombre: 'Bruno',
      tipo: 'perro',
      raza: 'Mestizo',
      estado: 5,
      ubicacion: 'Nvo. Chimbote.',
      departamento: '',
      provincia: 'Santa',
      distrito: 'Nvo. Chimbote.',
      latitud: -9.129,
      longitud: -78.521,
      creado_en: new Date(Date.now() - 86_400_000).toISOString(),
      imagen_principal: {
        id_imagen_mascota: 'adopt-img-6',
        id_reporte_mascota: 'adopt-6',
        url: '/images/adopt/bruno.png',
        es_principal: true,
        creado_en: new Date().toISOString(),
      },
      usuario: { id_usuario: 'usr-a3', nombre: 'Refugio Norte', foto_perfil: '/images/avatar-carlos.png' },
      caracteristicas: { sexo: 'Macho' },
      total_likes: 19,
      total_comentarios: 2,
      liked_por_usuario: false,
    },
  ]);

  readonly savedPetIds = signal<Set<string>>(new Set());

  toggleSave(pet: PetReport): void {
    const current = new Set(this.savedPetIds());
    if (current.has(pet.id_reporte_mascota)) {
      current.delete(pet.id_reporte_mascota);
    } else {
      current.add(pet.id_reporte_mascota);
    }
    this.savedPetIds.set(current);
  }
}
