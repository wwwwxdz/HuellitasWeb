import { Component, input, output, effect, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReporteMascotaPuntoMapa, PetReport } from '../../../../core/models/pet.model';
import { MapComponent } from '../map-component/map-component';
import { ButtonComponent } from '../../../../shared/components/button/button';
import { BottomSheetComponent } from '../../../../shared/components/bottom-sheet/bottom-sheet';

@Component({
  selector: 'app-location-filter-modal',
  standalone: true,
  imports: [FormsModule, MapComponent, ButtonComponent, BottomSheetComponent],
  templateUrl: './location-filter-modal.html',
  styleUrl: './location-filter-modal.scss'
})
export class LocationFilterModal {
  isOpen = input<boolean>(false);
  initialCenter = input<[number, number]>([-9.1214, -78.5308]);
  initialRadius = input<number>(15);
  /** Indica si el filtro geográfico ya estaba activo antes de abrir el modal */
  initialActive = input<boolean>(false);
  reports = input<(ReporteMascotaPuntoMapa | PetReport | any)[]>([]);

  closeModal = output<void>();
  /** Emite { center, radius, active }
   * active=true  → aplicar filtro geográfico
   * active=false → cancelar filtro geográfico */
  applyFilters = output<{ center: [number, number]; radius: number; active: boolean }>();

  tempCenter = signal<[number, number]>([-9.1214, -78.5308]);
  tempRadius = signal<number>(15);

  readonly quickRadii = [2, 5, 15, 30];

  readonly formattedCoords = computed(() => {
    const [lat, lng] = this.tempCenter();
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  });

  readonly sliderProgress = computed(() => {
    const min = 0.5;
    const max = 50;
    return Math.min(100, Math.max(0, ((this.tempRadius() - min) / (max - min)) * 100));
  });

  constructor() {
    // Al abrir el modal: inicializar valores temporales sin disparar consultas
    effect(() => {
      if (this.isOpen()) {
        const centerVal = this.initialCenter();
        const radiusVal = this.initialRadius() > 0 ? this.initialRadius() : 15;

        this.tempCenter.set(centerVal);
        this.tempRadius.set(radiusVal);
      }
    });
  }

  handleClose(): void {
    this.closeModal.emit();
  }

  /** Cancelar o cerrar manualmente: solo cierra sin emitir ni disparar consultas */
  handleCancel(): void {
    this.handleClose();
  }

  /** Aplicar: emite la selección temporal solo cuando el usuario confirma */
  handleApply(): void {
    this.applyFilters.emit({
      center: this.tempCenter(),
      radius: this.tempRadius(),
      active: true,
    });
    this.handleClose();
  }

  /** El usuario hizo clic o arrastró el pin en el mapa → actualiza solo el estado temporal */
  updateTempCenter(coords: [number, number]): void {
    this.tempCenter.set(coords);
  }

  /** El usuario movió el slider de radio → actualiza solo el estado temporal */
  updateTempRadius(radius: number): void {
    this.tempRadius.set(radius);
  }
}
