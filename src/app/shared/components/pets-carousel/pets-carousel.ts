import {
  Component,
  input,
  output,
  signal,
  computed,
  ElementRef,
  viewChild,
  AfterViewInit,
  OnDestroy,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { PetCardModel } from '../../../core/models/pet.model';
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
export class PetsCarouselComponent implements AfterViewInit, OnDestroy {
  readonly cardsTrack = viewChild<ElementRef<HTMLElement>>('cardsTrack');

  /** Lista de reportes de mascotas en formato ligero a mostrar en el carrusel */
  readonly pets = input.required<PetCardModel[]>();

  /** Conjunto de IDs guardados como favoritos */
  readonly savedIds = input<Set<string>>(new Set());

  /** Texto del botón CTA inferior derecho */
  readonly ctaText = input<string>('Ver Todos los Reportes');

  /** Ruta del botón CTA inferior derecho */
  readonly ctaRoute = input<string>('/reports');

  /** Variante visual según el fondo de la sección padre */
  readonly theme = input<'dark' | 'light'>('dark');

  /** Muestra u oculta los filtros por especie encima del carrusel */
  readonly showSpeciesFilter = input<boolean>(true);

  /** Filtro de especie activo dentro del carrusel */
  readonly activeSpecies = signal<PetSpeciesFilter>('todos');

  /** Controla la revelación animada de las tarjetas */
  readonly cardsRevealed = signal<boolean>(false);

  /** Mascotas filtradas según la especie seleccionada */
  readonly filteredPets = computed<PetCardModel[]>(() => {
    const list = this.pets();
    const species = this.activeSpecies().toLowerCase().trim();
    if (species === 'todos') return list;

    return list.filter((pet) => {
      const tipo = (pet.tipo ?? '').toLowerCase();
      if (species === 'perro') return tipo.includes('perro');
      if (species === 'gato') return tipo.includes('gato');
      if (species === 'otro') return !tipo.includes('perro') && !tipo.includes('gato');
      return tipo.includes(species);
    });
  });

  /** Eventos hacia el componente padre */
  readonly save = output<PetCardModel>();
  readonly share = output<PetCardModel>();

  private intersectionObserver?: IntersectionObserver;

  constructor(private el: ElementRef<HTMLElement>) {}

  ngAfterViewInit(): void {
    // Observa cuándo el host entra en viewport y dispara la animación de cards
    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          this.cardsRevealed.set(true);
          this.intersectionObserver?.disconnect();
          this.intersectionObserver = undefined;
        }
      },
      { threshold: 0.05 }
    );
    this.intersectionObserver.observe(this.el.nativeElement);
  }

  ngOnDestroy(): void {
    this.intersectionObserver?.disconnect();
  }

  onSpeciesFilterChange(species: PetSpeciesFilter): void {
    this.activeSpecies.set(species);
    this.resetScroll();
    // Re-animar cards al cambiar filtro
    this.cardsRevealed.set(false);
    requestAnimationFrame(() => this.cardsRevealed.set(true));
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
