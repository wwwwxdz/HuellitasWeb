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
} from '@angular/core';
import { Router } from '@angular/router';
import { Navbar } from '../../../shared/components/navbar/navbar';
import { Footer } from '../../../shared/components/footer/footer';
import { ButtonComponent } from '../../../shared/components/button/button';
import { FilterBar } from '../components/filter-bar/filter-bar';
import { SideFilters, FilterValues } from '../components/side-filters/side-filters';
import { PetCard } from '../components/pet-card/pet-card';
import { LocationFilterModal } from '../components/location-filter-modal/location-filter-modal';
import { MapComponent } from '../components/map-component/map-component';
import { PetService } from '../../../core/services/pet.service';
import { AuthService } from '../../../core/auth/auth.service';
import { UserService } from '../../../core/services/user.service';
import { PetReport, Especie } from '../../../core/models/pet.model';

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
    ButtonComponent,
    FilterBar,
    SideFilters,
    PetCard,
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

  /** Query param `?estado=perdidos|encontrados` (enlazado vía withComponentInputBinding) */
  readonly estado = input<string | undefined>();

  readonly tabs = Object.entries(PETS_LIST_TABS).map(([id, cfg]) => ({
    id: id as PetsListTab,
    label: cfg.label,
  }));

  readonly activeTab = computed<PetsListTab>(() =>
    this.estado() === 'encontrados' ? 'encontrados' : 'perdidos',
  );
  readonly config = computed(() => PETS_LIST_TABS[this.activeTab()]);

  // Datos y estado
  readonly reports = signal<PetReport[]>([]);
  readonly loading = signal<boolean>(true);
  readonly loadingMore = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly page = signal<number>(1);
  readonly hasMore = signal<boolean>(false);
  readonly totalResults = signal<number>(0);
  readonly isMapModalOpen = signal<boolean>(false);
  readonly especies = signal<Especie[]>([]);

  /** Centro actual del mapa (mini-map preview) */
  readonly center = signal<[number, number]>([-9.1214, -78.5308]);
  readonly initialLocationLoaded = signal<boolean>(false);
  readonly userRadioLimit = signal<number>(15);

  /** Filtro geográfico unificado: se actualiza atómicamente */
  readonly geoFilter = signal<GeoFilter>({ lat: -9.1214, lng: -78.5308, radio: 15, active: false });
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
        this.fetchReports(tab, adv, order, geo, 1, false);
      });
    });
  }

  async ngOnInit(): Promise<void> {
    this.loadEspecies();
    await this.cargarUbicacionInicial();

    if (typeof window !== 'undefined') {
      window.addEventListener('pet-report-created', this.handleReportCreated);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('pet-report-created', this.handleReportCreated);
    }
  }

  selectTab(tab: PetsListTab): void {
    if (tab === this.activeTab()) return;
    this.router.navigate([], { queryParams: { estado: tab }, queryParamsHandling: 'merge' });
  }

  private async cargarUbicacionInicial(): Promise<void> {
    try {
      if (this.authService.isLoggedIn()) {
        const pref = await this.userService.getGeoPreferences();
        if (pref && typeof pref.lat === 'number' && typeof pref.lng === 'number') {
          this.center.set([pref.lat, pref.lng]);
          this.userRadioLimit.set(pref.radio_km || 15);
          this.geoFilter.set({ lat: pref.lat, lng: pref.lng, radio: pref.radio_km || 15, active: false });
          return;
        }
      }
      await this.obtenerUbicacionActual();
    } catch (err) {
      console.warn('Error al cargar ubicación inicial:', err);
    } finally {
      this.initialLocationLoaded.set(true);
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
    this.fetchReports(this.activeTab(), this.advancedFilters(), this.selectedOrder(), this.geoFilter(), 1, false);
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
    append: boolean,
  ): Promise<void> {
    const cfg = PETS_LIST_TABS[tab];

    if (append) {
      this.loadingMore.set(true);
    } else {
      this.loading.set(true);
      this.error.set(null);
    }

    try {
      const especieId = f.id_especie;
      const apiEspecieId = especieId && especieId !== 'otros' ? especieId : undefined;

      const response = await this.petService.getReportes({
        estado: cfg.apiEstado,
        search: f.search || undefined,
        id_especie: apiEspecieId,
        id_raza: f.id_raza || undefined,
        lat: geo.active ? geo.lat : undefined,
        lng: geo.active ? geo.lng : undefined,
        radio: geo.active ? geo.radio : undefined,
        order,
        page: pageNum,
        limit: 12,
      });

      // Evita pintar respuestas de una pestaña que ya no está activa
      if (tab !== this.activeTab()) return;

      let newData = (response.data || []).filter((r) => cfg.estados.includes(r.estado));

      if (especieId === 'otros') {
        newData = this.filtrarOtrasEspecies(newData);
      }
      if (cfg.showReward && f.withReward) {
        newData = newData.filter((r) => this.tieneRecompensa(r));
      }
      newData = this.aplicarFiltrosCaracteristicas(newData, f);

      this.hasMore.set(response.hasMore);
      this.totalResults.set(cfg.apiEstado !== undefined ? response.total : newData.length);
      this.reports.set(append ? this.deduplicar([...this.reports(), ...newData]) : this.deduplicar(newData));
    } catch (err) {
      console.error('Error al obtener reportes:', err);
      this.error.set('No se pudieron cargar los reportes. Verifica tu conexión.');
    } finally {
      this.loading.set(false);
      this.loadingMore.set(false);
    }
  }

  handleFiltersApply(newFilters: FilterValues): void {
    this.advancedFilters.set(newFilters);
  }

  handleLoadMore(): void {
    const nextPage = this.page() + 1;
    this.page.set(nextPage);
    this.fetchReports(this.activeTab(), this.advancedFilters(), this.selectedOrder(), this.geoFilter(), nextPage, true);
  }

  reloadReports(): void {
    this.fetchReports(this.activeTab(), this.advancedFilters(), this.selectedOrder(), this.geoFilter(), 1, false);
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
    this.isMapModalOpen.set(true);
  }

  closeMapFilter(): void {
    this.isMapModalOpen.set(false);
  }

  getStatusLabel(estado: number): 'perdido' | 'avistado' | 'encontrado' | 'reunido' {
    if (estado === 2) return 'perdido';
    if (estado === 3) return 'avistado';
    if (estado === 4) return 'reunido';
    return 'encontrado';
  }

  getTimeAgo(creadoEn: string): string {
    const diff = Date.now() - new Date(creadoEn).getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 1) return 'Hace un momento';
    if (mins < 60) return `Hace ${mins}m`;
    if (hours < 24) return `Hace ${hours}h`;
    return `Hace ${days}d`;
  }

  getTags(r: PetReport): string[] {
    return [r.raza, r.tipo].filter(Boolean);
  }

  tieneRecompensa(r: PetReport): boolean {
    const c = r.caracteristicas as Record<string, unknown> | undefined;
    const desc = r.descripcion?.toLowerCase() || '';
    return (
      Boolean(r.recompensa) ||
      Boolean(c && (c['recompensa'] || c['has_reward'] || c['monto_recompensa'])) ||
      desc.includes('recompensa') ||
      desc.includes('ofrezco')
    );
  }

  private filtrarOtrasEspecies(list: PetReport[]): PetReport[] {
    const match = (...keys: string[]) =>
      this.especies().find((e) => keys.some((k) => e.nombre.toLowerCase().includes(k)))?.id_especie;
    const perro = match('perro', 'can');
    const gato = match('gato', 'felin');
    return list.filter((r) => r.id_especie !== perro && r.id_especie !== gato);
  }

  private deduplicar(list: PetReport[]): PetReport[] {
    const seen = new Set<string>();
    return list.filter((r) => {
      if (seen.has(r.id_reporte_mascota)) return false;
      seen.add(r.id_reporte_mascota);
      return true;
    });
  }

  private aplicarFiltrosCaracteristicas(list: PetReport[], f: FilterValues): PetReport[] {
    return list.filter((r) => {
      const c = r.caracteristicas;
      if (f.color && c?.color?.toLowerCase() !== f.color.toLowerCase()) return false;
      if (f.color_secundario && c?.color_secundario?.toLowerCase() !== f.color_secundario.toLowerCase()) return false;
      if (f.tamano && c?.tamano?.toLowerCase() !== f.tamano.toLowerCase()) return false;
      if (f.pelo && c?.pelo?.toLowerCase() !== f.pelo.toLowerCase()) return false;
      if (f.collar === 'si' && !c?.collar) return false;
      if (f.collar === 'no' && c?.collar) return false;
      return true;
    });
  }
}
