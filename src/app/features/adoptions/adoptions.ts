import { Component, OnInit, OnDestroy, inject, signal, computed, effect, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Navbar } from '../../shared/components/navbar/navbar';
import { Footer } from '../../shared/components/footer/footer';
import { PetCardComponent } from '../../shared/components/pet-card/pet-card';
import { ButtonComponent } from '../../shared/components/button/button';
import { PaginationComponent } from '../../shared/components/pagination/pagination';
import { InputComponent } from '../../shared/components/input/input';
import { Select, SelectOption } from '../../shared/components/select/select';
import { LabelComponent } from '../../shared/components/label/label';
import { OtherSpeciesModalComponent } from '../../shared/components/other-species-modal/other-species-modal';
import { PetService } from '../../core/services/pet.service';
import { PetCardModel, Especie, GetReportesFilters } from '../../core/models/pet.model';

type GenderFilter = 'todos' | 'macho' | 'hembra';
type OrderFilter = 'desc' | 'asc';

const ADOPTION_STATUS = 5;
const PAGE_SIZE = 12;

@Component({
  selector: 'app-adoptions',
  standalone: true,
  imports: [
    RouterLink,
    Navbar,
    Footer,
    PetCardComponent,
    ButtonComponent,
    PaginationComponent,
    InputComponent,
    Select,
    LabelComponent,
    OtherSpeciesModalComponent,
  ],
  templateUrl: './adoptions.html',
  styleUrl: './adoptions.scss',
})
export class AdoptionsComponent implements OnInit, OnDestroy {
  private readonly petService = inject(PetService);

  // Datos y paginación
  readonly pageSize = PAGE_SIZE;
  readonly pets = signal<PetCardModel[]>([]);
  readonly especies = signal<Especie[]>([]);
  readonly savedPetIds = signal<Set<string>>(new Set());
  readonly loading = signal<boolean>(true);
  readonly hasMore = signal<boolean>(false);
  readonly totalFromApi = signal<number>(0);
  readonly page = signal<number>(1);

  // Filtros
  readonly isMobileFiltersOpen = signal<boolean>(false);
  readonly isOtherSpeciesModalOpen = signal<boolean>(false);
  readonly selectedEspecieId = signal<string>('');
  readonly selectedGender = signal<GenderFilter>('todos');
  readonly selectedOrder = signal<OrderFilter>('desc');
  readonly searchInput = signal<string>('');
  readonly debouncedSearch = signal<string>('');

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

  readonly especiePerro = computed<Especie | null>(
    () =>
      this.especies().find((e) => {
        const n = e.nombre.toLowerCase();
        return n.includes('perro') || n.includes('can') || n.includes('dog');
      }) ?? null,
  );

  readonly especieGato = computed<Especie | null>(
    () =>
      this.especies().find((e) => {
        const n = e.nombre.toLowerCase();
        return n.includes('gato') || n.includes('felin') || n.includes('cat');
      }) ?? null,
  );

  /** Especies secundarias mostradas al abrir el modal "Otros" */
  readonly otherSpeciesList = computed<Especie[]>(() => {
    const list = this.especies().filter((e) => !this.isMainSpecies(e));
    return [...list].sort((a, b) => {
      const aGeneric = /^otros?$/i.test(a.nombre.trim()) ? 1 : 0;
      const bGeneric = /^otros?$/i.test(b.nombre.trim()) ? 1 : 0;
      if (aGeneric !== bGeneric) return aGeneric - bGeneric;
      return a.nombre.localeCompare(b.nombre, 'es');
    });
  });

  readonly selectedOtherSpecies = computed<Especie | null>(() => {
    const id = this.selectedEspecieId();
    if (!id) return null;
    return this.otherSpeciesList().find((e) => e.id_especie === id) ?? null;
  });

  readonly otrosDefaultIcon = computed<string>(() => {
    const generic = this.otherSpeciesList().find((e) => /^otros?$/i.test(e.nombre.trim()));
    return generic?.icono_url || '/icons/HuellaIcon.svg';
  });

  readonly activeFiltersCount = computed<number>(() => {
    let count = 0;
    if (this.selectedEspecieId()) count++;
    if (this.selectedGender() !== 'todos') count++;
    if (this.searchInput().trim()) count++;
    if (this.selectedOrder() !== 'desc') count++;
    return count;
  });

  readonly orderOptions: SelectOption[] = [
    { value: 'desc', label: 'Más recientes' },
    { value: 'asc', label: 'Más antiguos' },
  ];

  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private fetchSeq = 0;

  /** Skeletons para estado de carga inicial */
  readonly skeletonItems = Array.from({ length: 6 }, (_, i) => i);

  /** Mascotas visibles aplicando filtro local de sexo (el resto se filtra en API) */
  readonly filteredPets = computed<PetCardModel[]>(() => {
    const gender = this.selectedGender();
    const list = this.pets();
    if (gender === 'todos') return list;

    return list.filter((pet) => {
      const raw = (pet.sexo || '').toLowerCase();
      const isFemale = raw.includes('hembra') || raw.includes('female') || raw === 'h';
      return gender === 'hembra' ? isFemale : !isFemale;
    });
  });

  /** Total mostrado en la cabecera */
  readonly visibleCount = computed<number>(() =>
    this.selectedGender() === 'todos' ? this.totalFromApi() || this.pets().length : this.filteredPets().length,
  );

  /** Indica si hay al menos un filtro activo */
  readonly hasActiveFilters = computed<boolean>(
    () =>
      Boolean(this.selectedEspecieId()) ||
      this.selectedGender() !== 'todos' ||
      Boolean(this.searchInput().trim()) ||
      this.selectedOrder() !== 'desc',
  );

  constructor() {
    effect(() => {
      const especieId = this.selectedEspecieId();
      const order = this.selectedOrder();
      const search = this.debouncedSearch();

      untracked(() => {
        this.page.set(1);
        void this.fetchAdoptions(especieId, order, search, 1);
      });
    });
  }

  ngOnInit(): void {
    void this.loadEspecies();
  }

  ngOnDestroy(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
  }

  selectEspecie(id: string): void {
    this.selectedEspecieId.set(this.selectedEspecieId() === id ? '' : id);
  }

  openOtherSpeciesModal(): void {
    const others = this.otherSpeciesList();
    const hasSpecific = others.some((e) => !/^otros?$/i.test(e.nombre.trim()));
    if (hasSpecific || others.length > 1) {
      this.isOtherSpeciesModalOpen.set(true);
    } else if (others.length === 1) {
      this.selectEspecie(others[0].id_especie);
    }
  }

  onOtherSpeciesPicked(especie: Especie): void {
    this.selectedEspecieId.set(especie.id_especie);
  }

  isSvgUrl(url?: string | null): boolean {
    return !!url && /\.svg(\?|#|$)/i.test(url);
  }

  selectGender(gender: GenderFilter): void {
    this.selectedGender.set(gender);
  }

  onOrderChange(value: string): void {
    this.selectedOrder.set(value === 'asc' ? 'asc' : 'desc');
  }

  onSearchValueChange(value: string): void {
    this.searchInput.set(value);

    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.debouncedSearch.set(value.trim());
    }, 300);
  }

  clearSearch(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchInput.set('');
    this.debouncedSearch.set('');
  }

  clearAllFilters(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.selectedEspecieId.set('');
    this.selectedGender.set('todos');
    this.selectedOrder.set('desc');
    this.searchInput.set('');
    this.debouncedSearch.set('');
  }

  onPageChange(newPage: number): void {
    if (newPage === this.page() || this.loading()) return;
    this.page.set(newPage);
    void this.fetchAdoptions(
      this.selectedEspecieId(),
      this.selectedOrder(),
      this.debouncedSearch(),
      newPage,
    );
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  toggleSave(pet: PetCardModel): void {
    const current = new Set(this.savedPetIds());
    if (current.has(pet.id_reporte_mascota)) {
      current.delete(pet.id_reporte_mascota);
    } else {
      current.add(pet.id_reporte_mascota);
    }
    this.savedPetIds.set(current);
  }

  private async loadEspecies(): Promise<void> {
    try {
      const list = await this.petService.getEspecies();
      this.especies.set(list);
    } catch {
      this.especies.set([]);
    }
  }

  private async fetchAdoptions(
    especieId: string,
    order: OrderFilter,
    search: string,
    page: number,
  ): Promise<void> {
    const seq = ++this.fetchSeq;
    this.loading.set(true);

    const filters: GetReportesFilters = {
      estado: ADOPTION_STATUS,
      order,
      page,
      limit: PAGE_SIZE,
    };

    if (especieId) filters.id_especie = especieId;
    if (search) filters.search = search;

    try {
      const result = await this.petService.getReportesCards(filters);
      if (seq !== this.fetchSeq) return;

      const onlyAdoptions = this.deduplicar(result.data.filter((p) => p.estado === ADOPTION_STATUS));
      this.pets.set(onlyAdoptions);
      this.totalFromApi.set(result.total > 0 ? result.total : onlyAdoptions.length);
      this.hasMore.set(result.hasMore);
    } catch {
      if (seq !== this.fetchSeq) return;
      this.pets.set([]);
      this.totalFromApi.set(0);
      this.hasMore.set(false);
    } finally {
      if (seq === this.fetchSeq) {
        this.loading.set(false);
      }
    }
  }

  private deduplicar(list: PetCardModel[]): PetCardModel[] {
    const seen = new Set<string>();
    return list.filter((item) => {
      if (seen.has(item.id_reporte_mascota)) return false;
      seen.add(item.id_reporte_mascota);
      return true;
    });
  }
}
