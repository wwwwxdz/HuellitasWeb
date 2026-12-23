import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { PetService } from '../../../core/services/pet.service';
import { Especie } from '../../../core/models/pet.model';
import { OtherSpeciesModalComponent } from '../other-species-modal/other-species-modal';

export type PetSpeciesFilter = 'todos' | 'perro' | 'gato' | 'otro' | (string & {});
export type PetSpeciesFilterVariant = 'filled' | 'filled-light';

export interface PetSpeciesOption {
  id: 'todos' | 'perro' | 'gato' | 'otro';
  label: string;
  /** Icono SVG local de respaldo (usa máscara CSS con currentColor) */
  icon?: string;
  /** URL remota de icono desde el maestro /api/v1/especies */
  iconUrl?: string;
}

@Component({
  selector: 'app-pet-species-filter',
  standalone: true,
  imports: [OtherSpeciesModalComponent],
  templateUrl: './pet-species-filter.html',
  styleUrl: './pet-species-filter.scss',
})
export class PetSpeciesFilterComponent implements OnInit {
  private readonly petService = inject(PetService);

  /** Filtro de especie activo */
  readonly activeFilter = input<PetSpeciesFilter>('todos');

  /** Variante visual del filtro */
  readonly variant = input<PetSpeciesFilterVariant>('filled');

  /** Emite la especie seleccionada al padre */
  readonly filterChange = output<PetSpeciesFilter>();

  private readonly especies = signal<Especie[]>([]);
  readonly isOtherModalOpen = signal<boolean>(false);
  readonly selectedOtherSpecies = signal<Especie | null>(null);

  private isMainSpecies(e: Especie): boolean {
    const n = e.nombre.toLowerCase().trim();
    return (
      n.includes('perro') ||
      n.includes('can') ||
      n.includes('dog') ||
      n.includes('gato') ||
      n.includes('felin') ||
      n.includes('cat')
    );
  }

  /** Especies secundarias que aparecen al abrir el modal "Otros" */
  readonly otherSpeciesList = computed<Especie[]>(() => {
    const list = this.especies().filter((e) => !this.isMainSpecies(e));
    return [...list].sort((a, b) => {
      const aGeneric = /^otros?$/i.test(a.nombre.trim()) ? 1 : 0;
      const bGeneric = /^otros?$/i.test(b.nombre.trim()) ? 1 : 0;
      if (aGeneric !== bGeneric) return aGeneric - bGeneric;
      return a.nombre.localeCompare(b.nombre, 'es');
    });
  });

  readonly options = computed<PetSpeciesOption[]>(() => {
    const list = this.especies();
    const perroIconUrl = list.find((e) => {
      const n = e.nombre.toLowerCase();
      return n.includes('perro') || n.includes('can') || n.includes('dog');
    })?.icono_url;

    const gatoIconUrl = list.find((e) => {
      const n = e.nombre.toLowerCase();
      return n.includes('gato') || n.includes('felin') || n.includes('cat');
    })?.icono_url;

    const otherPicked = this.selectedOtherSpecies();
    const otrosDefaultIcon = this.otherSpeciesList().find((e) =>
      /^otros?$/i.test(e.nombre.trim()),
    )?.icono_url;

    const isOtherActive = this.isOptionActive('otro');

    return [
      { id: 'todos', label: 'Todos' },
      { id: 'perro', label: 'Perros', icon: '/icons/dogIcon.svg', iconUrl: perroIconUrl },
      { id: 'gato', label: 'Gatos', icon: '/icons/catIcon.svg', iconUrl: gatoIconUrl },
      {
        id: 'otro',
        label: isOtherActive && otherPicked ? otherPicked.nombre : 'Otros',
        icon: '/icons/HuellaIcon.svg',
        iconUrl: (isOtherActive && otherPicked?.icono_url) || otrosDefaultIcon,
      },
    ];
  });

  ngOnInit(): void {
    this.petService
      .getEspecies()
      .then((list) => this.especies.set(list || []))
      .catch(() => this.especies.set([]));
  }

  isSvgUrl(url?: string): boolean {
    if (!url) return false;
    return /\.svg(\?|#|$)/i.test(url);
  }

  isOptionActive(id: 'todos' | 'perro' | 'gato' | 'otro'): boolean {
    const current = this.activeFilter();
    if (id === 'otro') {
      return current !== 'todos' && current !== 'perro' && current !== 'gato';
    }
    return current === id;
  }

  selectFilter(id: 'todos' | 'perro' | 'gato' | 'otro'): void {
    if (id === 'otro') {
      const others = this.otherSpeciesList();
      const hasSpecificOthers = others.some((e) => !/^otros?$/i.test(e.nombre.trim()));
      if (hasSpecificOthers || others.length > 1) {
        this.isOtherModalOpen.set(true);
        return;
      }
      this.selectedOtherSpecies.set(null);
      if (this.activeFilter() !== 'otro') {
        this.filterChange.emit('otro');
      }
      return;
    }

    this.selectedOtherSpecies.set(null);
    if (this.activeFilter() === id) return;
    this.filterChange.emit(id);
  }

  onOtherSpeciesPicked(especie: Especie): void {
    const cleanName = especie.nombre.trim().toLowerCase();
    const isGeneric = /^otros?$/i.test(cleanName);
    this.selectedOtherSpecies.set(isGeneric ? null : especie);
    this.filterChange.emit(isGeneric ? 'otro' : cleanName);
  }
}
