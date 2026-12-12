import { Component, OnInit, signal, computed, inject, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PetService } from '../../../../core/services/pet.service';
import { PetReport } from '../../../../core/models/pet.model';
import { PetsCarouselComponent } from '../../../../shared/components/pets-carousel/pets-carousel';
import {
  ShowcaseTabsComponent,
  ShowcaseTabItem,
} from '../../../../shared/components/showcase-tabs/showcase-tabs';
import { ScrollRevealDirective } from '../../../../shared/directives/scroll-reveal.directive';

@Component({
  selector: 'app-pets-showcase-section',
  standalone: true,
  imports: [CommonModule, PetsCarouselComponent, ShowcaseTabsComponent, ScrollRevealDirective],
  templateUrl: './pets-showcase-section.html',
  styleUrl: './pets-showcase-section.scss',
})
export class PetsShowcaseSectionComponent implements OnInit {
  private readonly petService = inject(PetService);

  readonly carousel = viewChild(PetsCarouselComponent);

  /** Pestaña activa: 'lost' | 'found' */
  readonly activeTab = signal<'lost' | 'found'>('lost');

  readonly tabs: ShowcaseTabItem[] = [
    {
      id: 'lost',
      label: 'Mascotas perdidas',
      iconSrc: '/images/exclamacion.png',
      iconVariant: 'exclamation',
    },
    {
      id: 'found',
      label: 'Mascotas encontradas',
      iconSrc: '/images/corazon.png',
      iconVariant: 'heart',
    },
  ];

  /** Fecha de la cinta destacada */
  readonly bannerDate = signal<string>('Comparte y ayuda');

  /** Todos los reportes cargados (perdidos) */
  readonly lostPets = signal<PetReport[]>([]);

  /** Todos los reportes cargados (encontrados) */
  readonly foundPets = signal<PetReport[]>([]);

  /** IDs de mascotas guardadas como favoritas */
  readonly savedPetIds = signal<Set<string>>(new Set());

  /** Mascotas a mostrar según la pestaña activa */
  readonly displayedPets = computed<PetReport[]>(() => {
    const tab = this.activeTab();
    return tab === 'lost' ? this.lostPets() : this.foundPets();
  });

  async ngOnInit(): Promise<void> {
    await Promise.all([this.loadLost(), this.loadFound()]);
  }

  private async loadLost(): Promise<void> {
    const result = await this.petService.getReportes({ estado: 2, limit: 8 });
    const list = [...result.data];

    // Completar con cards de relleno si el backend devuelve menos de 6 para el carrusel
    const extraMocks: PetReport[] = [
      {
        id_reporte_mascota: 'demo-4',
        nombre: 'Luna',
        tipo: 'gato',
        raza: 'Mestizo',
        estado: 2,
        ubicacion: 'Av. Argentina',
        departamento: 'Ancash',
        provincia: 'Santa',
        distrito: 'Nuevo Chimbote',
        latitud: -9.124,
        longitud: -78.532,
        creado_en: new Date(Date.now() - 3600000 * 24).toISOString(),
        imagen_principal: {
          id_imagen_mascota: 'demo-img-4',
          id_reporte_mascota: 'demo-4',
          url: '/images/lost-luna.png',
          es_principal: true,
          creado_en: new Date().toISOString(),
        },
        usuario: { id_usuario: 'usr1', nombre: 'Juan Pérez', foto_perfil: '/images/avatar-maria.png' },
        caracteristicas: { sexo: 'Hembra' },
        total_likes: 9,
        total_comentarios: 2,
        liked_por_usuario: false,
      },
      {
        id_reporte_mascota: 'demo-5',
        nombre: 'Rocky',
        tipo: 'perro',
        raza: 'Pitbull',
        estado: 2,
        ubicacion: 'Urb. Buenos Aires',
        departamento: 'Ancash',
        provincia: 'Santa',
        distrito: 'Nuevo Chimbote',
        latitud: -9.128,
        longitud: -78.526,
        creado_en: new Date(Date.now() - 3600000 * 30).toISOString(),
        imagen_principal: {
          id_imagen_mascota: 'demo-img-5',
          id_reporte_mascota: 'demo-5',
          url: '/images/lost-rocky.png',
          es_principal: true,
          creado_en: new Date().toISOString(),
        },
        usuario: { id_usuario: 'usr3', nombre: 'Carlos Soto', foto_perfil: '/images/avatar-carlos.png' },
        caracteristicas: { sexo: 'Macho' },
        total_likes: 14,
        total_comentarios: 4,
        liked_por_usuario: false,
      },
      {
        id_reporte_mascota: 'demo-6',
        nombre: 'Mía',
        tipo: 'gato',
        raza: 'Siamés',
        estado: 2,
        ubicacion: 'Av. Pacífico',
        departamento: 'Ancash',
        provincia: 'Santa',
        distrito: 'Nuevo Chimbote',
        latitud: -9.132,
        longitud: -78.529,
        creado_en: new Date(Date.now() - 3600000 * 48).toISOString(),
        imagen_principal: {
          id_imagen_mascota: 'demo-img-6',
          id_reporte_mascota: 'demo-6',
          url: '/images/lost-mia.png',
          es_principal: true,
          creado_en: new Date().toISOString(),
        },
        usuario: { id_usuario: 'usr2', nombre: 'Lucía Gómez', foto_perfil: '/images/avatar-lucia.png' },
        caracteristicas: { sexo: 'Hembra' },
        total_likes: 11,
        total_comentarios: 2,
        liked_por_usuario: false,
      },
      {
        id_reporte_mascota: 'demo-7',
        nombre: 'Mallo',
        tipo: 'perro',
        raza: 'Mestizo',
        estado: 2,
        ubicacion: 'Av. Anchoveta',
        departamento: 'Ancash',
        provincia: 'Santa',
        distrito: 'Nuevo Chimbote',
        latitud: -9.126,
        longitud: -78.522,
        creado_en: new Date(Date.now() - 3600000 * 24).toISOString(),
        imagen_principal: {
          id_imagen_mascota: 'demo-img-7',
          id_reporte_mascota: 'demo-7',
          url: '/images/lost-max.png',
          es_principal: true,
          creado_en: new Date().toISOString(),
        },
        usuario: { id_usuario: 'usr1', nombre: 'Juan Pérez', foto_perfil: '/images/avatar-maria.png' },
        caracteristicas: { sexo: 'Macho' },
        total_likes: 17,
        total_comentarios: 5,
        liked_por_usuario: false,
      },
    ];

    for (const extra of extraMocks) {
      if (list.length >= 6) break;
      if (!list.some((item) => item.id_reporte_mascota === extra.id_reporte_mascota)) {
        list.push(extra);
      }
    }

    // Asegurar que la segunda card muestre la cinta de recompensa
    if (list.length >= 2 && !list[1].recompensa && !(list[1].monto_recompensa && list[1].monto_recompensa > 0)) {
      list[1] = {
        ...list[1],
        recompensa: true,
        monto_recompensa: 230,
      };
    }

    this.lostPets.set(list);
  }

  private async loadFound(): Promise<void> {
    const result = await this.petService.getReportes({ estado: 1, limit: 8 });
    this.foundPets.set(result.data);
  }

  setTab(tab: string): void {
    if (tab !== 'lost' && tab !== 'found') return;
    this.activeTab.set(tab);
    this.carousel()?.resetScroll();
  }

  /** Guardar/favorito */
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

