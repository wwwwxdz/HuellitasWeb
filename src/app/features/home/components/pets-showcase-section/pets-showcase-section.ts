import {
  Component,
  OnInit,
  signal,
  computed,
  inject,
  ElementRef,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { PetService } from '../../../../core/services/pet.service';
import { PetReport } from '../../../../core/models/pet.model';
import { PetCardComponent } from '../../../../shared/components/pet-card/pet-card';
import { CarouselArrowBtnComponent } from '../../../../shared/components/carousel-arrow-btn/carousel-arrow-btn';
import { DragScrollDirective } from '../../../../shared/directives/drag-scroll.directive';

@Component({
  selector: 'app-pets-showcase-section',
  standalone: true,
  imports: [
    CommonModule,
    PetCardComponent,
    CarouselArrowBtnComponent,
    DragScrollDirective,
  ],
  templateUrl: './pets-showcase-section.html',
  styleUrl: './pets-showcase-section.scss',
})
export class PetsShowcaseSectionComponent implements OnInit {
  private readonly petService = inject(PetService);

  readonly cardsTrack = viewChild<ElementRef<HTMLElement>>('cardsTrack');

  /** Pestaña activa: 'lost' | 'found' */
  readonly activeTab = signal<'lost' | 'found'>('lost');

  /** Fecha de la cinta destacada */
  readonly bannerDate = signal<string>('21/09/2026');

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
    this.lostPets.set(result.data);
  }

  private async loadFound(): Promise<void> {
    const result = await this.petService.getReportes({ estado: 1, limit: 8 });
    this.foundPets.set(result.data);
  }

  setTab(tab: 'lost' | 'found'): void {
    this.activeTab.set(tab);
    // Reiniciar scroll al cambiar pestaña
    const track = this.cardsTrack()?.nativeElement;
    if (track) track.scrollTo({ left: 0, behavior: 'smooth' });
  }

  /** Navegación del carrusel */
  scrollTrack(direction: 'prev' | 'next'): void {
    const track = this.cardsTrack()?.nativeElement;
    if (!track) return;
    const scrollAmount = 305;
    track.scrollBy({
      left: direction === 'prev' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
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

  isSaved(id: string): boolean {
    return this.savedPetIds().has(id);
  }
}

