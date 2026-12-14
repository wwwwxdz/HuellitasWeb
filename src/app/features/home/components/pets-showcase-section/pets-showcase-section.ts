import { Component, OnInit, signal, computed, inject, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PetService } from '../../../../core/services/pet.service';
import { PetCardModel } from '../../../../core/models/pet.model';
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
  readonly lostPets = signal<PetCardModel[]>([]);

  /** Todos los reportes cargados (encontrados) */
  readonly foundPets = signal<PetCardModel[]>([]);

  /** IDs de mascotas guardadas como favoritas */
  readonly savedPetIds = signal<Set<string>>(new Set());

  /** Mascotas a mostrar según la pestaña activa */
  readonly displayedPets = computed<PetCardModel[]>(() => {
    const tab = this.activeTab();
    return tab === 'lost' ? this.lostPets() : this.foundPets();
  });

  async ngOnInit(): Promise<void> {
    await Promise.all([this.loadLost(), this.loadFound()]);
  }

  private async loadLost(): Promise<void> {
    const result = await this.petService.getReportesCards({ estado: 2, limit: 8 });
    const list = [...result.data];

    // Completar con cards de relleno si el backend devuelve menos de 6 para el carrusel
    const extraMocks: PetCardModel[] = [
      {
        id_reporte_mascota: 'demo-4',
        nombre: 'Luna',
        tipo: 'gato',
        estado: 2,
        sexo: 'hembra',
        ubicacion: 'Av. Argentina',
        departamento: 'Ancash',
        distrito: 'Nuevo Chimbote',
        creado_en: new Date(Date.now() - 3600000 * 24).toISOString(),
        recompensa: false,
        monto_recompensa: 0,
        imagenes: ['/images/lost-luna.png'],
      },
      {
        id_reporte_mascota: 'demo-5',
        nombre: 'Rocky',
        tipo: 'perro',
        estado: 2,
        sexo: 'macho',
        ubicacion: 'Urb. Buenos Aires',
        departamento: 'Ancash',
        distrito: 'Nuevo Chimbote',
        creado_en: new Date(Date.now() - 3600000 * 30).toISOString(),
        recompensa: false,
        monto_recompensa: 0,
        imagenes: ['/images/lost-rocky.png'],
      },
      {
        id_reporte_mascota: 'demo-6',
        nombre: 'Mía',
        tipo: 'gato',
        estado: 2,
        sexo: 'hembra',
        ubicacion: 'Av. Pacífico',
        departamento: 'Ancash',
        distrito: 'Nuevo Chimbote',
        creado_en: new Date(Date.now() - 3600000 * 48).toISOString(),
        recompensa: false,
        monto_recompensa: 0,
        imagenes: ['/images/lost-mia.png'],
      },
      {
        id_reporte_mascota: 'demo-7',
        nombre: 'Mallo',
        tipo: 'perro',
        estado: 2,
        sexo: 'macho',
        ubicacion: 'Av. Anchoveta',
        departamento: 'Ancash',
        distrito: 'Nuevo Chimbote',
        creado_en: new Date(Date.now() - 3600000 * 24).toISOString(),
        recompensa: false,
        monto_recompensa: 0,
        imagenes: ['/images/lost-max.png'],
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
    const result = await this.petService.getReportesCards({ estado: 1, limit: 8 });
    this.foundPets.set(result.data);
  }

  setTab(tab: string): void {
    if (tab !== 'lost' && tab !== 'found') return;
    this.activeTab.set(tab);
    this.carousel()?.resetScroll();
  }

  /** Guardar/favorito */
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
