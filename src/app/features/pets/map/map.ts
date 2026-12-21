import { Component, OnInit, OnDestroy, signal, computed, inject, effect, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PetService } from '../../../core/services/pet.service';
import { AuthService } from '../../../core/auth/auth.service';
import { UserService } from '../../../core/services/user.service';
import { MapComponent as LeafletMapComponent } from '../components/map-component/map-component';
import { Navbar } from '../../../shared/components/navbar/navbar';
import { MiniPetCardComponent } from '../../../shared/components/mini-pet-card/mini-pet-card.component';
import {
  ReporteMascotaPuntoMapa,
  PetCardModel,
  PetReport,
  Especie,
  Avistamiento,
} from '../../../core/models/pet.model';
import { LocationService, LocationSearchResult } from '../../../core/services/location.service';
import { ToastService } from '../../../core/services/toast.service';
import { formatLocation } from '../../../core/utils/pet.utils';

@Component({
  selector: 'app-pet-map-page',
  standalone: true,
  imports: [CommonModule, FormsModule, LeafletMapComponent, Navbar, RouterModule, MiniPetCardComponent],
  templateUrl: './map.html',
  styleUrl: './map.scss',
})
export class MapComponent implements OnInit, OnDestroy {
  private readonly petService = inject(PetService);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly locationService = inject(LocationService);
  private readonly toastService = inject(ToastService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  // Estado del drawer lateral derecho en móvil/tableta
  isRightDrawerOpen = signal<boolean>(false);
  isDraggingDrawer = signal<boolean>(false);
  drawerDragOffsetX = signal<number>(0);

  private drawerDragMode: 'open' | 'close' = 'open';
  private drawerStartX = 0;
  private drawerMoved = false;
  private readonly onDrawerMoveBound = (e: PointerEvent) => this.onDrawerDragMove(e);
  private readonly onDrawerEndBound = (e: PointerEvent) => this.onDrawerDragEnd(e);

  // Lectura síncrona de preferencias cacheadas (sesión o localStorage) para 0ms sin salto
  private readonly initialGeo = this.userService.getCachedGeoPreferences();

  // Filtros reactivos con Signals
  searchQuery = signal<string>('');
  addressQuery = signal<string>('');
  addressSuggestions = signal<LocationSearchResult[]>([]);
  isSearchingAddress = signal<boolean>(false);
  selectedStatuses = signal<number[]>([1, 2, 3]); // 1=encontrado, 2=perdido, 3=avistado, 4=reunido
  radiusKm = signal<number>(this.initialGeo?.radio_km ?? 10);
  selectedEspecie = signal<string | null>(null);

  readonly statusOptions = [
    { id: 2, slug: 'perdido', label: 'Perdidos', icon: '/icons/warningTriangle.svg' },
    { id: 1, slug: 'encontrado', label: 'Encontrados', icon: '/icons/mapPinSolidIcon.svg' },
    { id: 3, slug: 'avistado', label: 'Avistados', icon: '/icons/lupaIcon.svg' },
    { id: 4, slug: 'reunido', label: 'Reunidos', icon: '/icons/heartIcon.svg' },
  ] as const;
  
  // Especies dinámicas del catálogo
  especies = signal<Especie[]>([]);
  idPerro = signal<string | null>(null);
  idGato = signal<string | null>(null);
  
  // Ubicación del mapa (arranca directo en la ubicación cacheada si existe)
  center = signal<[number, number]>(
    this.initialGeo ? [this.initialGeo.lat, this.initialGeo.lng] : [-9.1214, -78.5308],
  );
  zoom = signal<number>(13);

  // Si ya hay ubicación cacheada, montamos el mapa de inmediato sin skeleton ni salto
  initialLocationLoaded = signal<boolean>(this.initialGeo !== null);

  // Datos cargados de la API
  points = signal<(ReporteMascotaPuntoMapa | PetCardModel)[]>([]);
  resultsList = signal<PetCardModel[]>([]);
  selectedReport = signal<PetReport | null>(null);
  private lastQueryKey = '';

  // Avistamientos para el panel de reportes seleccionado
  sightings = signal<Avistamiento[]>([]);
  selectedSighting = signal<Avistamiento | null>(null);

  currentUser = this.authService.usuario;

  isOwnReport = computed(() => {
    const report = this.selectedReport();
    const user = this.currentUser();
    if (!report || !user) return false;
    return report.usuario?.id_usuario === user.id_usuario;
  });

  // Conteo dinámico por estado en los puntos cargados
  readonly statusCounts = computed<Record<number, number>>(() => {
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const pt of this.points()) {
      counts[pt.estado] = (counts[pt.estado] ?? 0) + 1;
    }
    return counts;
  });

  // Filtrado de puntos del mapa basado en los checkboxes de estados
  filteredPoints = computed(() => {
    const statuses = this.selectedStatuses();
    return this.points().filter(
      (pt) => statuses.includes(pt.estado) && pt.latitud != null && pt.longitud != null,
    );
  });

  constructor() {
    // Escuchar cambios de filtros/ubicación/especie (deduplicado por queryKey)
    effect(() => {
      if (!this.initialLocationLoaded()) {
        return;
      }

      const [lat, lng] = this.center();
      const rad = this.radiusKm();
      const especieFiltro = this.selectedEspecie();
      const search = this.searchQuery().trim();

      // Determinar qué ID enviar sin leer idPerro()/idGato() (evita redisparar el effect al cargar especies)
      const apiEspecieId =
        especieFiltro && especieFiltro !== 'otros' ? especieFiltro : undefined;

      // Deduplicar llamadas con los mismos parámetros
      const queryKey = `${lat.toFixed(5)}|${lng.toFixed(5)}|${rad}|${especieFiltro ?? ''}|${search}`;
      if (queryKey === this.lastQueryKey) {
        return;
      }
      this.lastQueryKey = queryKey;

      void this.cargarReportesMapa(lat, lng, rad, apiEspecieId, especieFiltro, search);
    });
  }

  private async cargarReportesMapa(
    lat: number,
    lng: number,
    radio: number,
    idEspecie: string | undefined,
    especieFiltro: string | null,
    search: string,
  ): Promise<void> {
    const reportsResponse = await this.petService.getReportesCards({
      lat,
      lng,
      radio,
      id_especie: idEspecie,
      search: search || undefined,
    });

    let reports = reportsResponse.data || [];

    // Si el filtro es 'otros', excluir localmente perro y gato
    if (especieFiltro === 'otros') {
      reports = reports.filter((r) => {
        const tipo = (r.tipo ?? '').toLowerCase();
        return !tipo.includes('perr') && !tipo.includes('gat');
      });
    }

    this.resultsList.set(reports);

    // Si ?view=card ya devuelve latitud/longitud, reutilizamos la misma respuesta (1 sola petición)
    const cardsWithCoords = reports.filter((r) => r.latitud != null && r.longitud != null);
    if (reports.length === 0 || cardsWithCoords.length > 0) {
      this.points.set(cardsWithCoords);
      return;
    }

    // Fallback automático a /reportes/mapa mientras ?view=card no incluya latitud/longitud
    const ptsResponse = await this.petService.getMapPoints({
      lat,
      lng,
      radio,
      id_especie: idEspecie,
    });
    let pts = ptsResponse.data || [];

    if (especieFiltro === 'otros') {
      const perroId = this.idPerro();
      const gatoId = this.idGato();
      pts = pts.filter((pt) => pt.id_especie !== perroId && pt.id_especie !== gatoId);
    }

    // Si hay búsqueda por texto, sincronizar los pines con los IDs encontrados en resultsList
    if (search) {
      const allowedIds = new Set(reports.map((r) => r.id_reporte_mascota));
      pts = pts.filter((pt) => allowedIds.has(pt.id_reporte_mascota));
    }

    this.points.set(pts);
  }

  async ngOnInit(): Promise<void> {
    await this.cargarEspecies();
    await this.cargarUbicacionInicial();
  }

  // Cargar catálogo de especies del backend
  async cargarEspecies(): Promise<void> {
    try {
      const listaEspecies = await this.petService.getEspecies();
      this.especies.set(listaEspecies || []);
      
      // Encontrar los IDs de perro y gato
      const perro = listaEspecies.find(e => 
        e.nombre.toLowerCase().includes('perr') || e.nombre.toLowerCase().includes('dog')
      );
      const gato = listaEspecies.find(e => 
        e.nombre.toLowerCase().includes('gat') || e.nombre.toLowerCase().includes('cat')
      );
      
      if (perro) this.idPerro.set(perro.id_especie);
      if (gato) this.idGato.set(gato.id_especie);
    } catch (err) {
      console.warn('Error al cargar catálogo de especies:', err);
    }
  }

  // Cargar ubicación basada en la prioridad de preferencias de usuario (stale-while-revalidate)
  async cargarUbicacionInicial(): Promise<void> {
    const hadCache = this.initialGeo !== null;

    try {
      if (this.authService.isLoggedIn()) {
        const pref = await this.userService.getGeoPreferences();
        if (pref && typeof pref.lat === 'number' && typeof pref.lng === 'number') {
          this.applyLocationIfChanged(pref.lat, pref.lng, pref.radio_km);
          return;
        }
      }

      // Solo pedir GPS si no teníamos caché previa
      if (!hadCache) {
        await this.obtenerUbicacionActual();
      }
    } catch (err) {
      console.warn('Error al cargar la ubicación inicial:', err);
    } finally {
      // Habilitar el mapa (si no estaba ya montado por caché)
      if (!this.initialLocationLoaded()) {
        this.initialLocationLoaded.set(true);
      }
    }
  }

  /** Actualiza center/radio únicamente si cambió respecto al estado actual para evitar saltos */
  private applyLocationIfChanged(lat: number, lng: number, radioKm?: number): void {
    const [curLat, curLng] = this.center();
    const moved = Math.abs(curLat - lat) > 0.0001 || Math.abs(curLng - lng) > 0.0001;
    if (moved) {
      this.center.set([lat, lng]);
    }
    if (radioKm && radioKm > 0 && radioKm !== this.radiusKm()) {
      this.radiusKm.set(radioKm);
    }
  }

  // Obtener geolocalización del navegador si está disponible
  obtenerUbicacionActual(): Promise<void> {
    return new Promise((resolve) => {
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            this.center.set([lat, lng]);
            this.zoom.set(13);
            this.userService.saveGeoPreferencesCache({
              lat,
              lng,
              radio_km: this.radiusKm(),
            });
            this.toastService.show('Ubicación de búsqueda actualizada mediante GPS.', 'success');
            resolve();
          },
          (err) => {
            console.warn('Error al obtener la ubicación actual:', err);
            let msg = 'No se pudo obtener la ubicación actual.';
            if (err.code === 1) {
              msg = 'Permiso de geolocalización denegado.';
            } else if (err.code === 2) {
              msg = 'La ubicación GPS no está disponible.';
            } else if (err.code === 3) {
              msg = 'Tiempo de espera agotado al obtener el GPS.';
            }
            this.toastService.show(msg, 'warning');
            resolve();
          },
          { timeout: 7000 }
        );
      } else {
        this.toastService.show('La geolocalización no está soportada por tu navegador.', 'warning');
        resolve();
      }
    });
  }

  // Buscar dirección o ciudad escrita por el usuario
  async buscarDireccion(): Promise<void> {
    const query = this.addressQuery().trim();
    if (!query) {
      this.toastService.show('Por favor ingresa una dirección o ciudad para buscar.', 'warning');
      return;
    }

    this.isSearchingAddress.set(true);
    try {
      const results = await this.locationService.search(query);
      if (results && results.length > 0) {
        const first = results[0];
        const lat = Number(first.lat);
        const lon = Number(first.lon);
        if (!isNaN(lat) && !isNaN(lon)) {
          this.center.set([lat, lon]);
          this.zoom.set(14);
          this.toastService.show(`Ubicación encontrada: ${first.display_name.split(',')[0]}`, 'success');
        } else {
          this.toastService.show('No se pudieron procesar las coordenadas de la dirección.', 'error');
        }
      } else {
        this.toastService.show('No se encontró ninguna ubicación con esa descripción.', 'warning');
      }
    } catch (err) {
      console.error('Error al buscar dirección:', err);
      this.toastService.show('Ocurrió un error al buscar la dirección.', 'error');
    } finally {
      this.isSearchingAddress.set(false);
    }
  }

  private addressDebounceTimer: any = null;

  // Buscar sugerencias en tiempo real con debounce timer
  onAddressInputChange(query: string): void {
    this.addressQuery.set(query);
    const trimmed = query.trim();
    
    if (this.addressDebounceTimer) {
      clearTimeout(this.addressDebounceTimer);
    }

    if (trimmed.length < 3) {
      this.addressSuggestions.set([]);
      return;
    }

    // Esperar 1.5 segundos a que el usuario termine de escribir antes de consultar
    this.addressDebounceTimer = setTimeout(async () => {
      try {
        const res = await this.locationService.search(trimmed);
        this.addressSuggestions.set(res || []);
      } catch (err) {
        console.error('Error al obtener sugerencias de dirección:', err);
      }
    }, 1500);
  }

  // Seleccionar una dirección de la lista de sugerencias typeahead
  seleccionarSugerencia(suggestion: LocationSearchResult): void {
    const lat = Number(suggestion.lat);
    const lon = Number(suggestion.lon);
    if (!isNaN(lat) && !isNaN(lon)) {
      this.center.set([lat, lon]);
      this.zoom.set(14);
      const shortName = suggestion.display_name.split(',')[0];
      this.addressQuery.set(shortName);
      this.toastService.show(`Ubicación seleccionada: ${shortName}`, 'success');
    }
    this.addressSuggestions.set([]);
  }

  // Manejar click en el mapa para recolocar el centro de búsqueda
  onMapClick(coords: [number, number]): void {
    this.center.set(coords);
  }

  // Cargar detalles de un reporte específico al hacer click en su marcador
  async onMarkerClick(idReporte: string): Promise<void> {
    try {
      this.selectedSighting.set(null); // Limpiar avistamiento temporal previo al cambiar de mascota
      const [report, sightingsData] = await Promise.all([
        this.petService.getReporte(idReporte),
        this.petService.getSightings(idReporte),
      ]);
      this.selectedReport.set(report);

      // Filtrar avistamientos aceptados (estado === 1)
      const reportSightings = (sightingsData || []).filter((s) => s.estado === 1);
      this.sightings.set(reportSightings);

      if (this.isBrowser && window.innerWidth <= 920) {
        this.isRightDrawerOpen.set(true);
      }
    } catch (error) {
      console.error('Error al cargar reporte:', error);
    }
  }

  // Alternar estados en los checkboxes
  toggleStatus(status: number): void {
    const current = this.selectedStatuses();
    if (current.includes(status)) {
      this.selectedStatuses.set(current.filter(s => s !== status));
    } else {
      this.selectedStatuses.set([...current, status]);
    }
  }

  ngOnDestroy(): void {
    this.removeDrawerListeners();
  }

  openRightDrawer(): void {
    if (this.drawerMoved) return;
    this.isRightDrawerOpen.set(true);
  }

  closeRightDrawer(): void {
    this.isRightDrawerOpen.set(false);
  }

  onDrawerDragStart(event: PointerEvent, mode: 'open' | 'close'): void {
    if (!this.isBrowser || window.innerWidth > 920) return;
    this.drawerDragMode = mode;
    this.drawerStartX = event.clientX;
    this.drawerMoved = false;
    this.isDraggingDrawer.set(true);
    this.drawerDragOffsetX.set(0);

    window.addEventListener('pointermove', this.onDrawerMoveBound, { passive: true });
    window.addEventListener('pointerup', this.onDrawerEndBound);
    window.addEventListener('pointercancel', this.onDrawerEndBound);
  }

  private onDrawerDragMove(event: PointerEvent): void {
    if (!this.isDraggingDrawer()) return;
    const deltaX = event.clientX - this.drawerStartX;
    if (Math.abs(deltaX) > 6) {
      this.drawerMoved = true;
    }

    if (this.drawerDragMode === 'open') {
      // Jalar hacia la izquierda (negativo)
      this.drawerDragOffsetX.set(Math.min(0, Math.max(deltaX, -340)));
    } else {
      // Jalar hacia la derecha (positivo) para cerrar
      this.drawerDragOffsetX.set(Math.max(0, deltaX));
    }
  }

  private onDrawerDragEnd(event: PointerEvent): void {
    if (!this.isDraggingDrawer()) return;
    this.removeDrawerListeners();
    const deltaX = event.clientX - this.drawerStartX;
    this.isDraggingDrawer.set(false);
    this.drawerDragOffsetX.set(0);

    if (this.drawerDragMode === 'open' && deltaX < -45) {
      this.isRightDrawerOpen.set(true);
    } else if (this.drawerDragMode === 'close' && deltaX > 65) {
      this.isRightDrawerOpen.set(false);
    }

    setTimeout(() => {
      this.drawerMoved = false;
    }, 50);
  }

  private removeDrawerListeners(): void {
    if (!this.isBrowser) return;
    window.removeEventListener('pointermove', this.onDrawerMoveBound);
    window.removeEventListener('pointerup', this.onDrawerEndBound);
    window.removeEventListener('pointercancel', this.onDrawerEndBound);
  }

  // Limpiar el reporte seleccionado de la barra lateral derecha
  clearSelectedReport(): void {
    this.selectedReport.set(null);
    this.sightings.set([]);
    this.selectedSighting.set(null); // Limpiar avistamiento temporal al cerrar el detalle
  }

  // Centrar el mapa en el reporte seleccionado
  centerMapOnReport(): void {
    const report = this.selectedReport();
    if (report && typeof report.latitud === 'number' && typeof report.longitud === 'number') {
      this.center.set([report.latitud, report.longitud]);
      this.zoom.set(15);
    }
  }

  // Centrar el mapa en las coordenadas de un avistamiento específico
  centerMapOnSighting(sighting: Avistamiento): void {
    if (sighting && typeof sighting.latitud === 'number' && typeof sighting.longitud === 'number') {
      this.center.set([sighting.latitud, sighting.longitud]);
      this.zoom.set(15);
    }
  }

  // Alternar el marcador temporal de avistamiento en el mapa
  toggleSightingMarker(sighting: Avistamiento): void {
    const current = this.selectedSighting();
    if (current && current.id_avistamiento === sighting.id_avistamiento) {
      // Si ya está seleccionado, lo desactivamos y removemos el marcador del mapa
      this.selectedSighting.set(null);
    } else {
      // Si no está seleccionado, formamos la ubicación temporal y recentramos la cámara
      this.selectedSighting.set(sighting);
      this.centerMapOnSighting(sighting);
    }
  }



  // Filtrado rápido de tipo mascota por el navbar flotante
  filtrarPorEspecie(idEspecie: string | null): void {
    this.selectedEspecie.set(idEspecie);
  }

  // Enviar suscripción a alertas en esa zona
  suscribirAlertas(): void {
    alert(`Te has suscrito correctamente a las alertas en un radio de ${this.radiusKm()} km.`);
  }

  getFormattedLocation(loc: string | undefined | null): string {
    return formatLocation(loc, 3);
  }
}
