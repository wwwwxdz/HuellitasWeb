import {
  Component,
  input,
  output,
  signal,
  computed,
  ElementRef,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PetReport } from '../../../core/models/pet.model';
import { PetCardComponent } from '../pet-card/pet-card';
import { CarouselArrowBtnComponent } from '../carousel-arrow-btn/carousel-arrow-btn';
import { ButtonComponent } from '../button/button';
import { DragScrollDirective } from '../../directives/drag-scroll.directive';
import {
  PetSpeciesFilterComponent,
  PetSpeciesFilter,
} from '../pet-species-filter/pet-species-filter';

@Component({
  selector: 'app-pets-carousel',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    PetCardComponent,
    CarouselArrowBtnComponent,
    ButtonComponent,
    DragScrollDirective,
    PetSpeciesFilterComponent,
  ],
  templateUrl: './pets-carousel.html',
  styleUrl: './pets-carousel.scss',
})
export class PetsCarouselComponent {
  readonly cardsTrack = viewChild<ElementRef<HTMLElement>>('cardsTrack');

  /** Lista de reportes de mascotas a mostrar en el carrusel */
  readonly pets = input.required<PetReport[]>();

  /** Conjunto de IDs guardados como favoritos */
  readonly savedIds = input<Set<string>>(new Set());

  /** Texto del botón CTA inferior derecho */
  readonly ctaText = input<string>('Ver Todos los Reportes');

  /** Ruta del botón CTA inferior derecho */
  readonly ctaRoute = input<string>('/pets/reports');

  /** Variante visual según el fondo de la sección padre */
  readonly theme = input<'dark' | 'light'>('dark');

  /** Muestra u oculta los filtros por especie encima del carrusel */
  readonly showSpeciesFilter = input<boolean>(true);

  /** Filtro de especie activo dentro del carrusel */
  readonly activeSpecies = signal<PetSpeciesFilter>('todos');

  /** Mascotas filtradas según la especie seleccionada */
  readonly filteredPets = computed<PetReport[]>(() => {
    const list = this.pets();
    const species = this.activeSpecies();
    if (species === 'todos') return list;

    return list.filter((pet) => {
      const tipo = (pet.tipo ?? '').toLowerCase();
      if (species === 'perro') return tipo.includes('perro');
      if (species === 'gato') return tipo.includes('gato');
      return !tipo.includes('perro') && !tipo.includes('gato');
    });
  });

  /** Eventos hacia el componente padre */
  readonly save = output<PetReport>();
  readonly share = output<PetReport>();

  onSpeciesFilterChange(species: PetSpeciesFilter): void {
    this.activeSpecies.set(species);
    this.resetScroll();
  }

  isSaved(id: string): boolean {
    return this.savedIds().has(id);
  }

  scrollTrack(direction: 'prev' | 'next'): void {
    const track = this.cardsTrack()?.nativeElement;
    if (!track) return;
    const scrollAmount = 345;
    track.scrollBy({
      left: direction === 'prev' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  }

  resetScroll(): void {
    const track = this.cardsTrack()?.nativeElement;
    if (track) track.scrollTo({ left: 0, behavior: 'smooth' });
  }
}
