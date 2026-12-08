import {
  Component,
  input,
  output,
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

  /** Eventos hacia el componente padre */
  readonly save = output<PetReport>();
  readonly share = output<PetReport>();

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
