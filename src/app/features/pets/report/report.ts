import { Component, OnInit, signal, inject, computed } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { PetService } from '../../../core/services/pet.service';
import { AuthService } from '../../../core/auth/auth.service';
import { MapComponent } from '../components/map-component/map-component';
import { Navbar } from '../../../shared/components/navbar/navbar';
import { Footer } from '../../../shared/components/footer/footer';
import { Especie, Raza, Color, CreateReporteMascotaRequest } from '../../../core/models/pet.model';
import { Select, SelectOption } from '../../../shared/components/select/select';
import { SelectOptionsPipe, toSelectOptions } from '../../../shared/pipes/select-options.pipe';
import { LabelComponent } from '../../../shared/components/label/label';
import { Tabs, TabOption } from '../../../shared/components/tabs/tabs';
import { LocationService } from '../../../core/services/location.service';
import { DatePicker } from '../../../shared/components/date-picker/date-picker';
import { CheckboxComponent } from '../../../shared/components/checkbox/checkbox';
import { TimePickerComponent } from '../../../shared/components/time-picker/time-picker.component';
import { CloudinaryService } from '../../../core/services/cloudinary.service';
import { MentionInputDirective } from '../../../shared/directives/mention-input.directive';
import { ToastService } from '../../../core/services/toast.service';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { ButtonComponent } from '../../../shared/components/button/button';
import { PetCardBadgeComponent } from '../../../shared/components/pet-card-badge/pet-card-badge';
import { TagsInputComponent } from '../../../shared/components/tags-input/tags-input';
import { OtherSpeciesModalComponent } from '../../../shared/components/other-species-modal/other-species-modal';

const OTHER_SPECIES_TRIGGER = '__otros__';

@Component({
  selector: 'app-report-page',
  standalone: true,
  imports: [
    FormsModule,
    MapComponent,
    Navbar,
    Footer,
    Select,
    LabelComponent,
    Tabs,
    DatePicker,
    CheckboxComponent,
    TimePickerComponent,
    MentionInputDirective,
    SelectOptionsPipe,
    ButtonComponent,
    PetCardBadgeComponent,
    TagsInputComponent,
    OtherSpeciesModalComponent,
  ],
  templateUrl: './report.html',
  styleUrl: './report.scss',
})
export class ReportComponent implements OnInit {
  private readonly petService = inject(PetService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly locationService = inject(LocationService);
  private readonly cloudinaryService = inject(CloudinaryService);
  private readonly toastService = inject(ToastService);
  private readonly analytics = inject(AnalyticsService);

  isSubmitted = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  isUserVerified = signal<boolean>(true);
  createdReportId = signal<string | null>(null);
  copiedShareLink = signal<boolean>(false);

  readonly isAdopcion = computed<boolean>(() => this.estado() === 5);

  readonly successHeadline = computed<string>(() => {
    switch (this.estado()) {
      case 5:
        return '¡Un nuevo hogar está en camino!';
      case 1:
        return '¡Gracias por darle una esperanza!';
      case 3:
        return '¡Cada pista nos acerca más!';
      case 2:
      default:
        return '¡No estás solo, la comunidad está contigo!';
    }
  });

  readonly successMessage = computed<string>(() => {
    const petName = this.nombre().trim() || 'esta huellita';
    switch (this.estado()) {
      case 5:
        return `La ficha de adopción de ${petName} ya está visible en la sección de Adopciones. ¡Compártela para que encuentre a su familia ideal muy pronto!`;
      case 1:
        return `Tu reporte sobre ${petName} ya brilla en el mapa. Acabamos de avisar a las personas de la zona para ayudar a reunirlo con su familia.`;
      case 3:
        return `Tu avistamiento de ${petName} ya está visible en tiempo real. Esa información puede ser la clave para que vuelva a casa hoy.`;
      case 2:
      default:
        return `La alerta de ${petName} ya está activa en el mapa en tiempo real y notificamos a los vecinos cercanos. ¡Compártela para llegar aún más lejos!`;
    }
  });

  readonly estadoOptions: TabOption[] = [
    { value: 2, label: 'Se Perdió', icon: 'error_outline' },
    { value: 1, label: 'La Encontré', icon: 'check_circle_outline' },
    { value: 3, label: 'La Avisté', icon: 'visibility' },
    { value: 5, label: 'En Adopción', icon: 'favorite' },
  ];

  readonly estadoSelectOptions: SelectOption[] = [
    { value: '2', label: 'Se Perdió' },
    { value: '1', label: 'La Encontré' },
    { value: '3', label: 'La Avisté' },
    { value: '5', label: 'En Adopción' },
  ];

  readonly edadOptions: SelectOption[] = [
    { value: 'cachorro', label: 'Cachorro (menor a 1 año)' },
    { value: 'joven', label: 'Joven (1 a 3 años)' },
    { value: 'adulto', label: 'Adulto (3 a 7 años)' },
    { value: 'senior', label: 'Senior (más de 7 años)' },
  ];

  readonly condicionEncontradoOptions: SelectOption[] = [
    { value: 'deambulando', label: 'Deambulando' },
    { value: 'abandonado', label: 'Abandonado' },
    { value: 'en_riesgo', label: 'En riesgo' },
    { value: 'no_identificado', label: 'No identificado' },
    { value: 'fallecido', label: 'Fallecido' },
  ];

  // Listas de catálogo
  especies = signal<Especie[]>([]);
  razas = signal<Raza[]>([]);
  coloresList = signal<Color[]>([]);
  isOtherSpeciesModalOpen = signal<boolean>(false);

  private isMainSpecies(e: Especie): boolean {
    const n = e.nombre.toLowerCase().trim();
    return n.includes('perro') || n.includes('can') || n.includes('dog') ||
      n.includes('gato') || n.includes('felin') || n.includes('cat');
  }

  /** Especies secundarias que aparecen al abrir el modal "Otros" */
  readonly otherSpeciesList = computed<Especie[]>(() => {
    const list = this.especies().filter((e) => !this.isMainSpecies(e));
    // Poner registros genéricos ("Otro" / "Otros") al final de la lista
    return [...list].sort((a, b) => {
      const aGeneric = /^otros?$/i.test(a.nombre.trim()) ? 1 : 0;
      const bGeneric = /^otros?$/i.test(b.nombre.trim()) ? 1 : 0;
      if (aGeneric !== bGeneric) return aGeneric - bGeneric;
      return a.nombre.localeCompare(b.nombre, 'es');
    });
  });

  /** Opciones del select principal: solo Perro, Gato y Otros (+ la especie secundaria elegida si aplica) */
  readonly mainSpeciesOptions = computed<SelectOption[]>(() => {
    const list = this.especies();
    const opts: SelectOption[] = [];

    const perro = list.find((e) => {
      const n = e.nombre.toLowerCase();
      return n.includes('perro') || n.includes('can') || n.includes('dog');
    });
    const gato = list.find((e) => {
      const n = e.nombre.toLowerCase();
      return n.includes('gato') || n.includes('felin') || n.includes('cat');
    });

    if (perro) {
      opts.push({
        value: perro.id_especie,
        label: perro.nombre,
        iconUrl: perro.icono_url || '/icons/perroIcon.svg',
      });
    }

    if (gato) {
      opts.push({
        value: gato.id_especie,
        label: gato.nombre,
        iconUrl: gato.icono_url || '/icons/gatoIcon.svg',
      });
    }

    // Si ya seleccionó una especie secundaria desde el modal, mostrarla como seleccionada
    const selectedId = this.selectedEspecieId();
    const selectedOther = this.otherSpeciesList().find((e) => e.id_especie === selectedId);
    if (selectedOther) {
      opts.push({
        value: selectedOther.id_especie,
        label: selectedOther.nombre,
        iconUrl: selectedOther.icono_url || '/icons/HuellaIcon.svg',
      });
    }

    if (this.otherSpeciesList().length > 0) {
      const otrosIcon = this.otherSpeciesList().find((e) => /^otros?$/i.test(e.nombre.trim()))?.icono_url;
      opts.push({
        value: OTHER_SPECIES_TRIGGER,
        label: selectedOther ? 'Cambiar otra especie...' : 'Otros',
        iconUrl: otrosIcon || '/icons/HuellaIcon.svg',
      });
    }

    return opts;
  });

  readonly sexoOptions: SelectOption[] = [
    { value: 'M', label: 'Macho' },
    { value: 'H', label: 'Hembra' },
    { value: 'N', label: 'No sé / Desconocido' },
  ];

  readonly tamanoOptions: SelectOption[] = [
    { value: 'pequeño', label: 'Pequeño (ej. Chihuahua, Gatos)' },
    { value: 'mediano', label: 'Mediano (ej. Cocker)' },
    { value: 'grande', label: 'Grande (ej. Golden Retriever, Labrador)' },
  ];

  readonly pelajeOptions: SelectOption[] = [
    { value: 'corto', label: 'Corto' },
    { value: 'largo', label: 'Largo' },
    { value: 'medio', label: 'Medio' },
    { value: 'rizado', label: 'Rizado' },
    { value: 'sin pelo', label: 'Sin pelo' },
  ];

  coloresSelectOptions = computed<SelectOption[]>(() => {
    return toSelectOptions(this.coloresList(), { valueKey: 'nombre', labelKey: 'nombre', hexKey: 'hex', capitalize: 'first' });
  });

  colorSecundarioOptions = computed<SelectOption[]>(() => {
    const primary = this.color();
    const filtered = this.coloresList().filter((c) => c.nombre !== primary);
    return toSelectOptions(filtered, { valueKey: 'nombre', labelKey: 'nombre', hexKey: 'hex', capitalize: 'first' });
  });

  currentStep = signal<number>(1);

  // --- Datos del Paso 1 ---
  selectedEspecieId = signal<string>('');
  especieSelectValue = signal<string>('');
  selectedRazaId = signal<string>('');
  nombre = signal<string>('');
  estado = signal<number>(2); // 2 = Perdido (defecto), 1 = Encontrado, 3 = Avistado
  condicionEncontrado = signal<string>('');
  sexo = signal<string>('');
  color = signal<string>('');
  colorSecundario = signal<string>('');
  tamano = signal<string>('mediano'); // pequeño, mediano, grande
  pelo = signal<string>('corto');
  collar = signal<boolean>(false);
  collarColor = signal<string>('');
  recompensa = signal<boolean>(false);
  montoRecompensa = signal<number>(0);

  // --- Datos específicos de Adopción (estado = 5) ---
  edad = signal<string>('');
  vacunado = signal<boolean>(false);
  esterilizado = signal<boolean>(false);
  desparasitado = signal<boolean>(false);
  idealDepartamento = signal<boolean>(false);
  amigableNinos = signal<boolean>(false);
  caracteristicasTags = signal<string[]>([]);
  descripcion = signal<string>('');
  uploadedImages = signal<string[]>([]); // URLs base64 de fotos cargadas para previsualizar
  uploadedFiles = signal<File[]>([]); // Archivos reales cargados
  radio = signal<number>(500);

  // --- Datos del Paso 2 ---
  fechaAvistamientoDate = signal<Date | null>(new Date());
  fechaAvistamiento = computed(() => {
    const d = this.fechaAvistamientoDate();
    if (!d) return '';
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  horaAvistamiento = signal<string>(this.obtenerHoraActualRedondeada());
  direccion = signal<string>('');
  referencia = signal<string>('');

  // Coordenadas en el mapa
  latitud = signal<number>(-9.1214);
  longitud = signal<number>(-78.5308);
  mapCenter = signal<[number, number]>([-9.1214, -78.5308]);
  locationSelected = signal<boolean>(false);

  private obtenerHoraActualRedondeada(): string {
    const now = new Date();
    let hours = now.getHours();
    const minutes = now.getMinutes();
    let roundedMin = '00';

    if (minutes >= 8 && minutes < 23) {
      roundedMin = '15';
    } else if (minutes >= 23 && minutes < 38) {
      roundedMin = '30';
    } else if (minutes >= 38 && minutes < 53) {
      roundedMin = '45';
    } else if (minutes >= 53) {
      roundedMin = '00';
      hours = (hours + 1) % 24;
    }

    return `${String(hours).padStart(2, '0')}:${roundedMin}`;
  }

  async ngOnInit(): Promise<void> {
    // Preseleccionar estado si viene por queryParam (ej. /report?estado=5)
    const estadoParam = this.route.snapshot.queryParamMap.get('estado');
    if (estadoParam) {
      const parsed = Number(estadoParam);
      if ([1, 2, 3, 5].includes(parsed)) {
        this.onEstadoChange(parsed);
      } else if (estadoParam.toLowerCase() === 'adopcion') {
        this.onEstadoChange(5);
      }
    }

    // Validar si el usuario está verificado
    const user = this.authService.usuario();
    if (user && user.dni_verificado === false) {
      this.isUserVerified.set(false);
      return; // Detener carga adicional
    }

    // Cargar Catálogos
    try {
      const espList = await this.petService.getEspecies();
      this.especies.set(espList);

      const colList = await this.petService.getColores();
      this.coloresList.set(colList);
    } catch (err) {
      console.error('Error al inicializar formulario de reportes:', err);
    }

    // Inicializar con ubicación actual si está disponible
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          this.latitud.set(lat);
          this.longitud.set(lng);
          this.mapCenter.set([lat, lng]);
          this.locationSelected.set(true);

          try {
            const res = await this.locationService.reverse(lat, lng);
            if (res && res.display_name) {
              this.direccion.set(res.display_name);
            }
          } catch (err) {
            console.error('Error al realizar geocodificación de GPS inicial:', err);
          }
        },
        (err) => {
          console.info(
            'No se otorgaron permisos de GPS al inicio, el usuario deberá seleccionar manualmente en el mapa.',
          );
        },
      );
    }
  }

  // Manejar selección en el select principal de Especie
  onEspecieSelectChange(value: string): void {
    if (value === OTHER_SPECIES_TRIGGER) {
      this.especieSelectValue.set(OTHER_SPECIES_TRIGGER);
      queueMicrotask(() => this.especieSelectValue.set(this.selectedEspecieId()));
      this.isOtherSpeciesModalOpen.set(true);
      return;
    }
    this.selectedEspecieId.set(value);
    this.especieSelectValue.set(value);
    void this.onEspecieChange(value);
  }

  // Manejar selección desde el modal "Otras especies"
  onOtherSpeciesPicked(especie: Especie): void {
    this.selectedEspecieId.set(especie.id_especie);
    this.especieSelectValue.set(especie.id_especie);
    void this.onEspecieChange(especie.id_especie);
  }

  // Cargar razas asociadas a la especie seleccionada
  async onEspecieChange(idEspecie: string): Promise<void> {
    this.selectedRazaId.set('');
    if (!idEspecie) {
      this.razas.set([]);
      return;
    }
    try {
      const razasFiltered = await this.petService.getRazas(idEspecie);
      this.razas.set(razasFiltered);
    } catch (err) {
      console.error('Error al cargar razas:', err);
    }
  }

  // Manejo de la simulación de subida de imágenes (Convierte a Base64)
  onFileSelected(event: any): void {
    const files = event.target.files;
    if (files && files.length > 0) {
      const newFiles = Array.from(files) as File[];
      this.uploadedFiles.update((prev) => [...prev, ...newFiles]);

      for (let i = 0; i < files.length; i++) {
        const reader = new FileReader();
        reader.onload = (e: any) => {
          const base64 = e.target.result;
          this.uploadedImages.update((prev) => [...prev, base64]);
        };
        reader.readAsDataURL(files[i]);
      }
    }
  }

  removeImage(index: number): void {
    this.uploadedImages.update((current) => current.filter((_, i) => i !== index));
    this.uploadedFiles.update((current) => current.filter((_, i) => i !== index));
  }

  // Control del Mapa en el Paso 2
  async onMapClick(coords: [number, number]): Promise<void> {
    this.latitud.set(coords[0]);
    this.longitud.set(coords[1]);
    this.mapCenter.set(coords);
    this.locationSelected.set(true);

    try {
      const res = await this.locationService.reverse(coords[0], coords[1]);
      if (res && res.display_name) {
        this.direccion.set(res.display_name);
      }
    } catch (err) {
      console.error('Error al realizar geocodificación inversa:', err);
    }
  }

  onEstadoChange(nuevoEstado: number): void {
    this.estado.set(nuevoEstado);
    if (nuevoEstado === 1 || nuevoEstado === 5) {
      this.recompensa.set(false);
      this.montoRecompensa.set(0);
    }
    if (nuevoEstado !== 1) {
      this.condicionEncontrado.set('');
    }
    if (nuevoEstado === 5) {
      this.collar.set(false);
      this.collarColor.set('');
    }
  }

  // Navegación del Asistente
  nextStep(): void {
    if (this.currentStep() === 1) {
      if (!this.selectedEspecieId()) {
        this.toastService.warning('Por favor selecciona una especie.');
        return;
      }
      if (this.razas().length > 0 && !this.selectedRazaId()) {
        this.toastService.warning('Por favor selecciona una raza.');
        return;
      }
      if (!this.sexo()) {
        this.toastService.warning('Por favor selecciona el sexo de la mascota.');
        return;
      }
      if (this.estado() === 2 && !this.nombre().trim()) {
        this.toastService.warning('Las mascotas perdidas requieren ingresar un nombre.');
        return;
      }
      this.currentStep.set(2);
      this.analytics.capture('report_step_completed', { step: 1, estado: this.estado() });
    } else if (this.currentStep() === 2) {
      if (!this.color()) {
        this.toastService.warning('Por favor selecciona el color principal de la mascota.');
        return;
      }
      this.currentStep.set(this.isAdopcion() ? 4 : 3);
      this.analytics.capture('report_step_completed', { step: 2, estado: this.estado() });
    } else if (this.currentStep() === 3) {
      if (!this.isAdopcion() && !this.fechaAvistamientoDate()) {
        this.toastService.warning('Por favor selecciona la fecha del suceso.');
        return;
      }
      if (!this.isAdopcion() && !this.horaAvistamiento()) {
        this.toastService.warning('Por favor ingresa la hora aproximada.');
        return;
      }
      if (!this.locationSelected() || this.latitud() === null || this.longitud() === null) {
        this.toastService.warning(
          'Por favor, selecciona una ubicación exacta en el mapa haciendo clic o usando el botón de GPS.',
        );
        return;
      }
      if (!this.direccion().trim()) {
        this.toastService.warning(
          'Por favor, ingresa una dirección física aproximada o haz clic en el mapa para autocompletarla.',
        );
        return;
      }
      this.currentStep.set(4);
    }
  }

  prevStep(): void {
    if (this.currentStep() === 4 && this.isAdopcion()) {
      this.currentStep.set(2);
      return;
    }
    if (this.currentStep() > 1) {
      this.currentStep.set(this.currentStep() - 1);
    }
  }

  // Envío final del formulario
  async submitReport(): Promise<void> {
    const isAdopcion = this.isAdopcion();

    if (!this.selectedEspecieId()) {
      this.toastService.warning('Por favor selecciona una especie.');
      return;
    }
    if (this.estado() === 2 && !this.nombre().trim()) {
      this.toastService.warning('Las mascotas perdidas requieren ingresar un nombre.');
      return;
    }
    if (!isAdopcion && (!this.locationSelected() || this.latitud() === null || this.longitud() === null)) {
      this.toastService.warning('Por favor, selecciona una ubicación exacta en el mapa.');
      return;
    }
    if (!isAdopcion && !this.direccion().trim()) {
      this.toastService.warning('Por favor, ingresa una dirección física aproximada.');
      return;
    }
    if (this.uploadedFiles().length === 0) {
      this.toastService.warning('Por favor agrega al menos una foto de la mascota.');
      return;
    }

    this.isLoading.set(true);

    // Obtener ID del usuario autenticado
    const user = this.authService.usuario();
    const idUsuario = user?.id_usuario || 'usr-anonimo';

    // 1. Subir imágenes a Cloudinary antes de enviar el reporte al backend
    let imageUrls: string[] = [];
    try {
      const idReporteTemp = crypto.randomUUID();
      const folder = `usuarios/${idUsuario}/reportes/${idReporteTemp}`;
      imageUrls = await Promise.all(
        this.uploadedFiles().map((file) => this.cloudinaryService.uploadImage(file, folder)),
      );
    } catch (cloudinaryErr) {
      console.error('Error al subir imágenes a Cloudinary:', cloudinaryErr);
      this.toastService.error(
        'Hubo un error al subir las imágenes a la nube. Por favor inténtalo de nuevo.',
      );
      this.isLoading.set(false);
      return;
    }

    const isEncontrado = this.estado() === 1;
    const skipReward = isEncontrado || isAdopcion;
    const recompensaFinal = skipReward ? false : this.recompensa();
    const montoRecompensaFinal = skipReward ? 0 : (this.recompensa() ? Number(this.montoRecompensa()) : 0);

    // Generar características extendidas
    const caracteristicas = {
      color: this.color(),
      color_secundario: this.colorSecundario(),
      sexo: this.sexo(),
      tamanio: this.tamano(),
      pelo: this.pelo(),
      caracteristicas_especiales: this.caracteristicasTags().join(', '),
      collar: isAdopcion ? false : this.collar(),
      collar_color: !isAdopcion && this.collar() ? this.collarColor() : '',
      referencia: isAdopcion ? undefined : (this.referencia().trim() || undefined),
      recompensa: recompensaFinal,
      monto_recompensa: montoRecompensaFinal,
      ...(isEncontrado && this.condicionEncontrado()
        ? { condicion_encontrado: this.condicionEncontrado() }
        : {}),
      ...(isAdopcion
        ? {
            edad: this.edad() || undefined,
            vacunado: this.vacunado(),
            esterilizado: this.esterilizado(),
            desparasitado: this.desparasitado(),
            ideal_departamento: this.idealDepartamento(),
            amigable_ninos: this.amigableNinos(),
          }
        : {}),
    };

    let desc = this.descripcion().trim();
    if (!isAdopcion && this.referencia().trim()) {
      desc = desc
        ? `${desc}\n\n(Referencia de ubicación: ${this.referencia().trim()})`
        : `Referencia de ubicación: ${this.referencia().trim()}`;
    }

    const request: CreateReporteMascotaRequest = {
      id_usuario: idUsuario,
      id_especie: this.selectedEspecieId() || undefined,
      id_raza: this.selectedRazaId() || undefined,
      estado: this.estado(),
      nombre: this.nombre().trim() || undefined,
      caracteristicas,
      descripcion: desc || undefined,
      latitud: isAdopcion ? undefined : this.latitud(),
      longitud: isAdopcion ? undefined : this.longitud(),
      radio: isAdopcion ? undefined : this.radio(),
      fecha_avistamiento: isAdopcion ? undefined : this.fechaAvistamiento(),
      hora_avistamiento: isAdopcion ? undefined : this.horaAvistamiento(),
      direccion: isAdopcion ? undefined : (this.direccion().trim() || undefined),
      ubicacion: isAdopcion ? 'A coordinar' : (this.direccion().trim() || 'Ubicación seleccionada en mapa'),
      departamento: isAdopcion ? undefined : 'Ancash',
      provincia: isAdopcion ? undefined : 'Santa',
      distrito: isAdopcion ? undefined : 'Nuevo Chimbote',
      imagenes: imageUrls,
      collar: isAdopcion ? false : this.collar(),
      collar_color: !isAdopcion && this.collar() ? this.collarColor().trim() : '',
      recompensa: recompensaFinal,
      monto_recompensa: montoRecompensaFinal,
    };

    try {
      const created = await this.petService.createReporte(request);
      const createdId = created?.id_reporte_mascota || (created as any)?.data?.id_reporte_mascota || null;
      this.createdReportId.set(createdId);
      this.isSubmitted.set(true);
      this.analytics.capture('report_published', {
        report_id: createdId,
        estado: this.estado(),
        condicion_encontrado: this.estado() === 1 ? this.condicionEncontrado() || null : null,
        has_reward: recompensaFinal,
        images_count: request.imagenes?.length ?? 0,
      });
      this.toastService.success(
        isAdopcion
          ? '¡Mascota publicada en adopción exitosamente!'
          : '¡Alerta de mascota publicada exitosamente!',
      );
    } catch (err) {
      console.error('Error al guardar reporte:', err);
      this.toastService.error('Hubo un error al guardar el reporte. Inténtalo de nuevo.');
    } finally {
      this.isLoading.set(false);
    }
  }

  goToProfile(): void {
    this.router.navigate(['/perfil']);
  }

  goToMap(): void {
    this.router.navigate(['/pets/map']);
  }

  goToAdoptions(): void {
    this.router.navigate(['/adoptions']);
  }

  viewCreatedReport(): void {
    const id = this.createdReportId();
    if (id) {
      this.router.navigate(['/pets/reports/detail', id]);
    } else {
      this.router.navigate(['/pets/map']);
    }
  }

  async shareCreatedReport(): Promise<void> {
    const id = this.createdReportId();
    const petName = this.nombre().trim() || 'esta mascota';
    const url = id
      ? `${window.location.origin}/pets/reports/detail/${id}`
      : `${window.location.origin}/pets/map`;
    const text =
      this.estado() === 5
        ? `Conoce a ${petName}, está buscando un hogar en adopción:`
        : this.estado() === 2
          ? `Ayúdanos a encontrar a ${petName}. Comparte esta alerta:`
          : `Mira este reporte sobre ${petName} en Huellitas al Rescate:`;

    if (navigator.share) {
      try {
        await navigator.share({ title: `Huellitas al Rescate — ${petName}`, text, url });
        return;
      } catch {
        // Usuario canceló el diálogo nativo; continuamos con copia al portapapeles
      }
    }

    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      this.copiedShareLink.set(true);
      this.toastService.success('¡Enlace copiado! Compártelo en tus redes para ayudar.');
      setTimeout(() => this.copiedShareLink.set(false), 3000);
    }
  }
}
