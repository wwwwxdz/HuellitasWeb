import { Component, computed, input, model, output, signal } from '@angular/core';
import { Especie } from '../../../core/models/pet.model';
import { ModalComponent } from '../modal/modal';
import { InputComponent } from '../input/input';

@Component({
  selector: 'app-other-species-modal',
  standalone: true,
  imports: [ModalComponent, InputComponent],
  templateUrl: './other-species-modal.html',
  styleUrl: './other-species-modal.scss',
})
export class OtherSpeciesModalComponent {
  /** Controla visibilidad del modal */
  readonly isOpen = model<boolean>(false);

  /** Lista de especies secundarias (excluyendo Perro y Gato) */
  readonly species = input<Especie[]>([]);

  /** ID de la especie actualmente seleccionada */
  readonly selectedId = input<string>('');

  /** Evento emitido al elegir una especie */
  readonly speciesSelected = output<Especie>();

  readonly searchQuery = signal<string>('');

  readonly filteredSpecies = computed<Especie[]>(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const list = this.species();
    if (!q) return list;
    return list.filter((e) => e.nombre.toLowerCase().includes(q));
  });

  onSelect(especie: Especie): void {
    this.speciesSelected.emit(especie);
    this.searchQuery.set('');
    this.isOpen.set(false);
  }

  onClosed(): void {
    this.searchQuery.set('');
    this.isOpen.set(false);
  }
}
