import { Component, input, output } from '@angular/core';

export type PetSpeciesFilter = 'todos' | 'perro' | 'gato' | 'otro';
export type PetSpeciesFilterVariant = 'filled' | 'filled-light';

export interface PetSpeciesOption {
  id: PetSpeciesFilter;
  label: string;
  icon?: string;
}

@Component({
  selector: 'app-pet-species-filter',
  standalone: true,
  imports: [],
  templateUrl: './pet-species-filter.html',
  styleUrl: './pet-species-filter.scss',
})
export class PetSpeciesFilterComponent {
  /** Filtro de especie activo */
  readonly activeFilter = input<PetSpeciesFilter>('todos');

  /** Variante visual del filtro */
  readonly variant = input<PetSpeciesFilterVariant>('filled');

  /** Emite la especie seleccionada al padre */
  readonly filterChange = output<PetSpeciesFilter>();

  readonly options: PetSpeciesOption[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'perro', label: 'Perros', icon: '/icons/dogIcon.svg' },
    { id: 'gato', label: 'Gatos', icon: '/icons/catIcon.svg' },
    { id: 'otro', label: 'Otros', icon: '/icons/HuellaIcon.svg' },
  ];

  selectFilter(id: PetSpeciesFilter): void {
    if (this.activeFilter() === id) return;
    this.filterChange.emit(id);
  }
}
