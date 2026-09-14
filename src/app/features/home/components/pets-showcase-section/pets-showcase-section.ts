import {
  Component,
  OnInit,
  signal,
  computed,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PetService } from '../../../../core/services/pet.service';
import { PetReport } from '../../../../core/models/pet.model';

@Component({
  selector: 'app-pets-showcase-section',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './pets-showcase-section.html',
  styleUrl: './pets-showcase-section.scss',
})
export class PetsShowcaseSectionComponent implements OnInit {
  private readonly petService = inject(PetService);

  /** Pestaña activa: 'lost' | 'found' */
  readonly activeTab = signal<'lost' | 'found'>('lost');

  /** Todos los reportes cargados (perdidos) */
  readonly lostPets = signal<PetReport[]>([]);

  /** Todos los reportes cargados (encontrados) */
  readonly foundPets = signal<PetReport[]>([]);

  /** Mascotas a mostrar según la pestaña activa (máx 3) */
  readonly displayedPets = computed<PetReport[]>(() => {
    const tab = this.activeTab();
    const pets = tab === 'lost' ? this.lostPets() : this.foundPets();
    return pets.slice(0, 3);
  });

  readonly linkTarget = computed(() =>
    this.activeTab() === 'lost' ? '/pets/lost' : '/pets/found',
  );

  async ngOnInit(): Promise<void> {
    await Promise.all([this.loadLost(), this.loadFound()]);
  }

  private async loadLost(): Promise<void> {
    const result = await this.petService.getReportes({ estado: 2, limit: 3 });
    this.lostPets.set(result.data);
  }

  private async loadFound(): Promise<void> {
    const result = await this.petService.getReportes({ estado: 1, limit: 3 });
    this.foundPets.set(result.data);
  }

  setTab(tab: 'lost' | 'found'): void {
    this.activeTab.set(tab);
  }

  /** Etiqueta del estado */
  getEstadoLabel(estado: number): string {
    return estado === 1 ? 'Encontrado' : 'Perdido';
  }

  /** Código de reporte formateado */
  getReportCode(id: string): string {
    const num = id.replace(/\D/g, '').slice(-5).padStart(5, '0');
    return `#PE-${num}`;
  }

  /** Posición de rotación para el efecto apilado */
  getCardRotation(index: number): number {
    const rotations = [-3, 0, 4.5];
    return rotations[index] ?? 0;
  }

  /** Offset horizontal para el efecto apilado */
  getCardOffset(index: number): number {
    return 0;
  }
}
