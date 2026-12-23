import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  input,
  signal,
  effect,
  untracked,
  computed,
  PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { Navbar } from '../../../shared/components/navbar/navbar';
import { Footer } from '../../../shared/components/footer/footer';
import { Tabs, TabOption } from '../../../shared/components/tabs/tabs';
import { FilterBar } from '../components/filter-bar/filter-bar';
import { SideFilters, FilterValues } from '../components/side-filters/side-filters';
import { PetCardComponent } from '../../../shared/components/pet-card/pet-card';
import { PaginationComponent } from '../../../shared/components/pagination/pagination';
import { LocationFilterModal } from '../components/location-filter-modal/location-filter-modal';
import { MapComponent } from '../components/map-component/map-component';
import { PetService } from '../../../core/services/pet.service';
import { AuthService } from '../../../core/auth/auth.service';
import { UserService } from '../../../core/services/user.service';
import { PetCardModel, Especie } from '../../../core/models/pet.model';

export type PetsListTab = 'perdidos' | 'encontrados';

interface PetsListTabConfig {
  label: string;
  title: string;
  description: string;
  emptyText: string;
  /** Estado enviado al backend (undefined = sin filtro en API) */
  apiEstado?: number;
  /** Estados permitidos al filtrar en cliente */
  estados: number[];
  showReward: boolean;
}

type GeoFilter = { lat: number; lng: number; radio: number; active: boolean };

const PETS_LIST_TABS: Record<PetsListTab, PetsListTabConfig> = {
  perdidos: {
    label: 'Perdidos',
    title: 'Mascotas Perdidas',
    description: 'Explora los reportes más recientes y ayuda a reunirlos con sus familias.',
    emptyText: 'No se encontraron reportes con los filtros aplicados.',
    estados: [2, 3],
    showReward: true,
  },
  encontrados: {
    label: 'Encontrados',
    title: 'Mascotas Encontradas',
    description: 'Explora los reportes de mascotas que han sido resguardadas o avistadas a salvo.',
    emptyText: 'No se encontraron mascotas encontradas con los filtros aplicados.',
    apiEstado: 1,
    estados: [1],
    showReward: false,
  },
};

@Component({
  selector: 'app-pets-list',
  standalone: true,
  imports: [
    Navbar,
    Footer,
    Tabs,
    FilterBar,
    SideFilters,
    PetCardComponent,
    PaginationComponent,
    LocationFilterModal,
    MapComponent,
  ],
  templateUrl: './pets-list.html',
  styleUrl: './pets-list.scss',
})
export class PetsListComponent implements OnInit, OnDestroy {
  private readonly petService = inject(PetService);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  // Drawer lateral de filtros en móvil/tableta
  readonly isCompactViewport = signal<boolean>(this.isBrowser ? window.innerWidth <= 920 : false);
  readonly isFiltersDrawerOpen = signal<boolean>(false);
  readonly isDraggingFilters = signal<boolean>(false);
  readonly filtersDragOffsetX = signal<number>(0);

  private mediaQueryList: MediaQueryList | null = null;
  private readonly onMediaQueryChange = (e: MediaQueryListEvent) => {
    this.isCompactViewport.set(e.matches);
    if (!e.matches) {
      this.isFiltersDrawerOpen.set(false);
    }
  };

  private filtersDragMode: 'open' | 'close' = 'open';
  private filtersStartX = 0;
  private filtersMoved = false;
  private readonly onFiltersMoveBound = (e: PointerEvent) => this.onFiltersDragMove(e);
  private readonly onFiltersEndBound = (e: PointerEvent) => this.onFiltersDragEnd(e);

  /** Query param `?estado=perdidos|encontrados` (enlazado vía withComponentInputBinding) */
  readonly estado = input<string | undefined>();

  readonly tabs: TabOption[] = [
    { label: 'Perdidos', value: 'perdidos', icon: 'campaign' },
    { label: 'Encontrados', value: 'encontrados', icon: 'favorite' },
  ];

  readonly activeTab = computed<PetsListTab>(() =>
    this.estado() === 'encontrados' ? 'encontrados' : 'perdidos',
  );
  readonly config = computed(() => PETS_LIST_TABS[this.activeTab()]);

  // Lectura síncrona de preferencias cacheadas (sesión o localStorage) para arranque instantáneo
  private readonly initialGeo = this.userService.getCachedGeoPreferences();

  // Datos y estado
  readonly pageSize = 12;
  readonly reports = signal<PetCardModel[]>([]);
  readonly loading = signal<boolean>(true);
  readonly error = signal<string | null>(null);
  readonly page = signal<number>(1);
  readonly hasMore = signal<boolean>(false);
  readonly totalResults = signal<number>(0);
  readonly isMapModalOpen = signal<boolean>(false);
  readonly especies = signal<Especie[]>([]);
  private fetchSeq = 0;

  /** Centro actual del mapa (mini-map preview) */
  readonly center = signal<[number, number]>(
    this.initialGeo ? [this.initialGeo.lat, this.initialGeo.lng] : [-9.1214, -78.5308],
  );
  readonly initialLocationLoaded = signal<boolean>(this.initialGeo !== null);
  readonly userRadioLimit = signal<number>(this.initialGeo?.radio_km ?? 15);

  /** Filtro geográfico unificado: se actualiza atómicamente */
  readonly geoFilter = signal<GeoFilter>({
    lat: this.initialGeo?.lat ?? -9.1214,
    lng: this.initialGeo?.lng ?? -78.5308,
    radio: this.initialGeo?.radio_km ?? 15,
    active: false,
  });
  readonly geoFilterActive = computed(() => this.geoFilter().active);

  // Filtros rápidos
  readonly selectedEspecieId = signal<string>('');
  readonly selectedOrder = signal<'asc' | 'desc'>('desc');
  readonly withRewardFilter = signal<boolean>(false);
  /** Espejo del radio para el filter-bar (bidireccional) */
  readonly radioFilter = signal<number>(0);

  // Filtros avanzados (sidebar)
  readonly advancedFilters = signal<FilterValues>({
    search: '',
    id_especie: '',
    id_raza: '',
    radio: 0,
    withReward: false,
  });

  readonly activeFiltersCount = computed<number>(() => {
    const f = this.advancedFilters();
    let count = 0;
    if (f.search?.trim()) count++;
    if (f.id_especie) count++;
    if (f.id_raza) count++;
    if (f.color) count++;
    if (f.color_secundario) count++;
    if (f.tamano) count++;
    if (f.pelo) count++;
    if (f.collar) count++;
    if (f.withReward) count++;
    if (this.geoFilterActive()) count++;
    return count;
  });

  constructor() {
    // advancedFilters → filtros rápidos
    effect(() => {
      const adv = this.advancedFilters();
      untracked(() => {
        if (this.selectedEspecieId() !== adv.id_especie) this.selectedEspecieId.set(adv.id_especie || '');
        if (this.withRewardFilter() !== adv.withReward) this.withRewardFilter.set(adv.withReward || false);
      });
    });

    // filtros rápidos → advancedFilters
    effect(() => {
      const esp = this.selectedEspecieId();
      const rew = this.withRewardFilter();
      this.advancedFilters.update((prev) =>
        prev.id_especie === esp && prev.withReward === rew
          ? prev
          : { ...prev, id_especie: esp, withReward: rew },
      );
    });

    // radioFilter → geoFilter.radio
    effect(() => {
      const r = this.radioFilter();
      this.geoFilter.update((g) => (g.radio === r ? g : { ...g, radio: r }));
    });

    // La recompensa solo aplica a perdidos
    effect(() => {
      if (!this.config().showReward) {
        untracked(() => this.withRewardFilter.set(false));
      }
    });

    // Effect principal de consulta
    effect(() => {
      if (!this.initialLocationLoaded()) return;

      const tab = this.activeTab();
      const geo = this.geoFilter();
      const order = this.selectedOrder();
      const adv = this.advancedFilters();

      untracked(() => {
        this.page.set(1);
        this.fetchReports(tab, adv, order, geo, 1);
      });
    });
  }

  async ngOnInit(): Promise<void> {
    this.loadEspecies();
    await this.cargarUbicacionInicial();

    if (typeof window !== 'undefined') {
      window.addEventListener('pet-report-created', this.handleReportCreated);
      this.mediaQueryList = window.matchMedia('(max-width: 920px)');
      this.isCompactViewport.set(this.mediaQueryList.matches);
      this.mediaQueryList.addEventListener('change', this.onMediaQueryChange);
    }
  }

  ngOnDestroy(): void {
    this.removeFiltersListeners();
    this.mediaQueryList?.removeEventListener('change', this.onMediaQueryChange);
    if (typeof window !== 'undefined') {
      window.removeEventListener('pet-report-created', this.handleReportCreated);
    }
  }

  openFiltersDrawer(): void {
    if (this.filtersMoved) return;
    this.isFiltersDrawerOpen.set(true);
  }

  closeFiltersDrawer(): void {
    this.isFiltersDrawerOpen.set(false);
  }

  onFiltersDragStart(event: PointerEvent, mode: 'open' | 'close'): void {
    if (!this.isBrowser || window.innerWidth > 920) return;
    this.filtersDragMode = mode;
    this.filtersStartX = event.clientX;
    this.filtersMoved = false;
    this.isDraggingFilters.set(true);
    this.filtersDragOffsetX.set(0);

    window.addEventListener('pointermove', this.onFiltersMoveBound, { passive: true });
    window.addEventListener('pointerup', this.onFiltersEndBound);
    window.addEventListener('pointercancel', this.onFiltersEndBound);
  }

  private onFiltersDragMove(event: PointerEvent): void {
    if (!this.isDraggingFilters()) return;
    const deltaX = event.clientX - this.filtersStartX;
    if (Math.abs(deltaX) > 6) {
      this.filtersMoved = true;
    }

    if (this.filtersDragMode === 'open') {
      // Jalar hacia la izquierda (negativo) desde el borde derecho
      this.filtersDragOffsetX.set(Math.min(0, Math.max(deltaX, -340)));
    } else {
      // Jalar hacia la derecha (positivo) para cerrar
      this.filtersDragOffsetX.set(Math.max(0, deltaX));
    }
  }

  private onFiltersDragEnd(event: PointerEvent): void {
    if (!this.isDraggingFilters()) return;
    this.removeFiltersListeners();
    const deltaX = event.clientX - this.filtersStartX;
    this.isDraggingFilters.set(false);
    this.filtersDragOffsetX.set(0);

    if (this.filtersDragMode === 'open' && deltaX < -45) {
      this.isFiltersDrawerOpen.set(true);
    } else if (this.filtersDragMode === 'close' && deltaX > 65) {
      this.isFiltersDrawerOpen.set(false);
    }

    setTimeout(() => {
      this.filtersMoved = false;
    }, 50);
  }

  private removeFiltersListeners(): void {
    if (!this.isBrowser) return;
    window.removeEventListener('pointermove', this.onFiltersMoveBound);
    window.removeEventListener('pointerup', this.onFiltersEndBound);
    window.removeEventListener('pointercancel', this.onFiltersEndBound);
  }

  selectTab(tab: PetsListTab): void {
    if (tab === this.activeTab()) return;
    this.router.navigate([], { queryParams: { estado: tab }, queryParamsHandling: 'merge' });
  }

  private async cargarUbicacionInicial(): Promise<void> {
    const hadCache = this.initialGeo !== null;

    try {
      if (this.authService.isLoggedIn()) {
        const pref = await this.userService.getGeoPreferences();
        if (pref && typeof pref.lat === 'number' && typeof pref.lng === 'number') {
          const [curLat, curLng] = this.center();
          const moved = Math.abs(curLat - pref.lat) > 0.0001 || Math.abs(curLng - pref.lng) > 0.0001;
          if (moved) {
            this.center.set([pref.lat, pref.lng]);
            this.geoFilter.update((g) => ({
              ...g,
              lat: pref.lat,
              lng: pref.lng,
              radio: pref.radio_km || 15,
            }));
          }
          if (pref.radio_km && pref.radio_km !== this.userRadioLimit()) {
            this.userRadioLimit.set(pref.radio_km);
          }
          return;
        }
      }

      if (!hadCache) {
        await this.obtenerUbicacionActual();
      }
    } catch (err) {
      console.warn('Error al cargar ubicación inicial:', err);
    } finally {
      if (!this.initialLocationLoaded()) {
        this.initialLocationLoaded.set(true);
      }
    }
  }

  private obtenerUbicacionActual(): Promise<void> {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        resolve();
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude: lat, longitude: lng } = pos.coords;
          this.center.set([lat, lng]);
          this.geoFilter.update((g) => ({ ...g, lat, lng }));
          resolve();
        },
        (err) => {
          console.warn('Error al obtener la ubicación actual:', err);
          resolve();
        },
        { timeout: 5000 },
      );
    });
  }

  private handleReportCreated = (): void => {
    this.page.set(1);
    this.fetchReports(this.activeTab(), this.advancedFilters(), this.selectedOrder(), this.geoFilter(), 1);
  };

  private async loadEspecies(): Promise<void> {
    try {
      this.especies.set(await this.petService.getEspecies());
    } catch (err) {
      console.error('Error al cargar especies:', err);
    }
  }

  private async fetchReports(
    tab: PetsListTab,
    f: FilterValues,
    order: 'asc' | 'desc',
    geo: GeoFilter,
    pageNum: number,
  ): Promise<void> {
    const cfg = PETS_LIST_TABS[tab];
    const seq = ++this.fetchSeq;

    this.loading.set(true);
    this.error.set(null);

    try {
      const especieId = f.id_especie;
      const apiEspecieId = especieId && especieId !== 'otros' ? especieId : undefined;

      const response = await this.petService.getReportesCards({
        estado: cfg.apiEstado,
        search: f.search || undefined,
        id_especie: apiEspecieId,
        id_raza: f.id_raza || undefined,
        lat: geo.active ? geo.lat : undefined,
        lng: geo.active ? geo.lng : undefined,
        radio: geo.active ? geo.radio : undefined,
        order,
        page: pageNum,
        limit: this.pageSize,
      });

      // Evita pintar respuestas obsoletas o de una pestaña que ya no está activa
      if (seq !== this.fetchSeq || tab !== this.activeTab()) return;

      let newData = (response.data || []).filter((r) => cfg.estados.includes(r.estado));

      if (especieId === 'otros') {
        newData = this.filtrarOtrasEspecies(newData);
      }
      if (cfg.showReward && f.withReward) {
        newData = newData.filter((r) => this.tieneRecompensa(r));
      }

      const deduplicated = this.deduplicar(newData);
      this.hasMore.set(response.hasMore);
      this.totalResults.set(response.total > 0 ? response.total : deduplicated.length);
      this.reports.set(deduplicated);
    } catch (err) {
      if (seq !== this.fetchSeq) return;
      console.error('Error al obtener reportes:', err);
      this.error.set('No se pudieron cargar los reportes. Verifica tu conexión.');
    } finally {
      if (seq === this.fetchSeq) {
        this.loading.set(false);
      }
    }
  }

  handleFiltersApply(newFilters: FilterValues): void {
    this.advancedFilters.set(newFilters);
  }

  onPageChange(newPage: number): void {
    if (newPage === this.page() || this.loading()) return;
    this.page.set(newPage);
    this.fetchReports(
      this.activeTab(),
      this.advancedFilters(),
      this.selectedOrder(),
      this.geoFilter(),
      newPage,
    );
    if (this.isBrowser) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  reloadReports(): void {
    this.fetchReports(
      this.activeTab(),
      this.advancedFilters(),
      this.selectedOrder(),
      this.geoFilter(),
      this.page(),
    );
  }

  handleMapFilterApply(event: { center: [number, number]; radius: number; active: boolean }): void {
    this.center.set(event.center);
    this.radioFilter.set(event.active ? event.radius : 0);
    this.geoFilter.set({ lat: event.center[0], lng: event.center[1], radio: event.radius, active: event.active });
  }

  handleClearGeoFilter(): void {
    this.radioFilter.set(0);
    this.geoFilter.set({ lat: this.center()[0], lng: this.center()[1], radio: 0, active: false });
  }

  openMapFilter(): void {
    this.isFiltersDrawerOpen.set(false);
    this.isMapModalOpen.set(true);
  }

  closeMapFilter(): void {
    this.isMapModalOpen.set(false);
  }

  tieneRecompensa(r: PetCardModel): boolean {
    return Boolean(r.recompensa) || (r.monto_recompensa ?? 0) > 0;
  }

  private filtrarOtrasEspecies(list: PetCardModel[]): PetCardModel[] {
    return list.filter((r) => {
      const tipo = (r.tipo ?? '').toLowerCase();
      return !tipo.includes('perr') && !tipo.includes('gat');
    });
  }

  private deduplicar(list: PetCardModel[]): PetCardModel[] {
    const seen = new Set<string>();
    return list.filter((r) => {
      if (seen.has(r.id_reporte_mascota)) return false;
      seen.add(r.id_reporte_mascota);
      return true;
    });
  }
}
