import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/theme/theme.service';
import { UserService } from '../../core/services/user.service';
import { CloudinaryService } from '../../core/services/cloudinary.service';
import { LocationService } from '../../core/services/location.service';
import { getAvatarUrl } from '../../core/utils/pet.utils';
import { MapComponent } from '../../features/pets/components/map-component/map-component';
import { Navbar } from '../../shared/components/navbar/navbar';
import { Footer } from '../../shared/components/footer/footer';
import { firstValueFrom } from 'rxjs';

interface UbigeoItem {
  departamento: string;
  provincia: string;
  distrito: string;
  nombre: string;
}

interface UbigeoData {
  reniec: UbigeoItem[];
}

interface SelectOption {
  value: string;
  label: string;
}

type SettingsTab = 'perfil' | 'mapa' | 'seguridad';

import { ButtonComponent } from '../../shared/components/button/button';
import { CodeInputComponent } from '../../shared/components/code-input/code-input';
import { ModalComponent } from '../../shared/components/modal/modal';
import { Select } from '../../shared/components/select/select';
import { BadgeComponent } from '../../shared/components/badge/badge';
import { AvatarCropperModalComponent } from '../../shared/components/avatar-cropper-modal/avatar-cropper-modal';

@Component({
  selector: 'app-ajustes',
  standalone: true,
  imports: [
    CommonModule, 
    ReactiveFormsModule, 
    RouterModule, 
    Navbar, 
    Footer, 
    MapComponent, 
    ButtonComponent,
    CodeInputComponent,
    ModalComponent,
    Select,
    BadgeComponent,
    AvatarCropperModalComponent
  ],
  templateUrl: './ajustes.html',
  styleUrl: './ajustes.scss',
})
export class AjustesComponent implements OnInit {
  private readonly authService = inject(AuthService);
  protected readonly themeService = inject(ThemeService);
  private readonly userService = inject(UserService);
  private readonly cloudinaryService = inject(CloudinaryService);
  private readonly locationService = inject(LocationService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  // Estado reactivo
  usuario = this.authService.usuario;
  perfilDetalle = signal<any>(null);
  activeTab = signal<SettingsTab>('perfil');
  isSaving = signal(false);
  isUploadingPhoto = signal(false);
  isCropperOpen = signal(false);
  pendingPhotoFile = signal<File | null>(null);
  saveSuccess = signal<string | null>(null);
  saveError = signal<string | null>(null);
  previewUrl = signal<string | null>(null);

  // Datos cargados dinámicamente de ubigeo-peru
  private ubigeoData: any = null;

  // Visibilidad de contraseñas
  showPasswordNuevo = signal(false);
  showPasswordConfirmar = signal(false);
  
  // Modal de advertencia de cambio de nombre (1 vez al mes)
  mostrarModalNombre = signal(false);
  pendingPerfilData: any = null;

  // Flujo de código de verificación por correo
  codigoEnviado = signal(false);
  enviandoCodigo = signal(false);

  // Formulario de perfil
  perfilForm!: FormGroup;
  // Formulario de seguridad (contraseña)
  seguridadForm!: FormGroup;

  // Preferencias de Ubicación del Ubigeo
  departamentos = signal<SelectOption[]>([]);
  provincias = signal<SelectOption[]>([]);
  distritos = signal<SelectOption[]>([]);
  currentAddress = signal<string>('Haz clic en el mapa para obtener la dirección descriptiva');

  async ngOnInit(): Promise<void> {
    this.buildForms();
    this.setupListeners();
    await Promise.all([this.cargarPerfilCompleto(), this.loadUbigeoData()]);
    this.patchPerfilForm();
  }

  private async cargarPerfilCompleto(): Promise<void> {
    const user = this.usuario();
    if (!user?.id_usuario) return;
    try {
      const res = await this.userService.getUsuarioById(user.id_usuario);
      this.perfilDetalle.set(res?.data ?? res ?? null);
    } catch (err) {
      console.error('Error al cargar detalle de perfil en ajustes:', err);
    }
  }

  private async loadUbigeoData(): Promise<void> {
    try {
      const module = await import('ubigeo-peru');
      this.ubigeoData = module.default || module;
      this.initUbigeo();
    } catch (err) {
      console.error('Error al cargar dinámicamente ubigeo-peru:', err);
    }
  }

  logout(): void {
    this.authService.logout();
  }

  crearReporte(): void {
    this.router.navigate(['/report']);
  }

  private buildForms(): void {
    this.perfilForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      telefono: [''],
      bio: ['', [Validators.maxLength(250)]],
      foto_perfil: [''],
      departamento: [''],
      provincia: [''],
      distrito: [''],
      latitud: [null],
      longitud: [null],
      radio: [10000] // default 10km (10000 metros)
    });

    this.seguridadForm = this.fb.group(
      {
        codigo_verificacion: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
        password_nuevo: ['', [Validators.required, Validators.minLength(6)]],
        password_confirmar: ['', Validators.required],
      },
      { validators: this.passwordsMatch }
    );
  }

  private passwordsMatch(group: AbstractControl) {
    const nuevo = group.get('password_nuevo')?.value;
    const confirmar = group.get('password_confirmar')?.value;
    return nuevo === confirmar ? null : { noMatch: true };
  }

  private initUbigeo(): void {
    if (!this.ubigeoData) return;
    try {
      const list = (this.ubigeoData as unknown as UbigeoData).reniec
        .filter((i: UbigeoItem) => i.provincia === '00' && i.distrito === '00')
        .map((i: UbigeoItem) => ({ value: i.nombre, label: i.nombre }));
      this.departamentos.set(list);
    } catch (err) {
      console.error('Error al inicializar ubigeo:', err);
    }
  }

  private setupListeners(): void {
    this.perfilForm.get('departamento')?.valueChanges.subscribe(deptName => {
      if (!this.ubigeoData) return;
      if (!deptName) {
        this.provincias.set([]);
        this.distritos.set([]);
        this.perfilForm.patchValue({ provincia: '', distrito: '' }, { emitEvent: false });
        return;
      }
      const dept = (this.ubigeoData as unknown as UbigeoData).reniec.find((i: UbigeoItem) => i.nombre === deptName && i.provincia === '00');
      const deptCode = dept?.departamento || '';
      
      const provs = (this.ubigeoData as unknown as UbigeoData).reniec
        .filter((i: UbigeoItem) => i.departamento === deptCode && i.provincia !== '00' && i.distrito === '00')
        .map((i: UbigeoItem) => ({ value: i.nombre, label: i.nombre }));
      this.provincias.set(provs);
      
      this.perfilForm.patchValue({ provincia: '', distrito: '' }, { emitEvent: false });
      this.distritos.set([]);
    });

    this.perfilForm.get('provincia')?.valueChanges.subscribe(provName => {
      if (!this.ubigeoData) return;
      if (!provName) {
        this.distritos.set([]);
        this.perfilForm.patchValue({ distrito: '' }, { emitEvent: false });
        return;
      }
      const deptName = this.perfilForm.get('departamento')?.value;
      const dept = (this.ubigeoData as unknown as UbigeoData).reniec.find((i: UbigeoItem) => i.nombre === deptName && i.provincia === '00');
      const deptCode = dept?.departamento || '';

      const prov = (this.ubigeoData as unknown as UbigeoData).reniec.find((i: UbigeoItem) => 
        i.departamento === deptCode && i.nombre === provName && i.distrito === '00'
      );
      const provCode = prov?.provincia || '';

      const dists = (this.ubigeoData as unknown as UbigeoData).reniec
        .filter((i: UbigeoItem) => i.departamento === deptCode && i.provincia === provCode && i.distrito !== '00')
        .map((i: UbigeoItem) => ({ value: i.nombre, label: i.nombre }));
      this.distritos.set(dists);

      this.perfilForm.patchValue({ distrito: '' }, { emitEvent: false });
    });
  }

  // Aliases públicos para el template (la lógica real se ejecuta en setupListeners vía valueChanges)
  onDepartamentoChange(_value: string): void { /* handled by valueChanges listener */ }
  onProvinciaChange(_value: string): void { /* handled by valueChanges listener */ }

  onLocationChange(event: [number, number]): void {
    const [lat, lng] = event;
    this.perfilForm.patchValue({
      latitud: lat,
      longitud: lng
    });
    this.updateAddress(lat, lng);
  }

  readonly quickRadiiKm = [2, 5, 10, 25];

  get radiusSliderProgress(): number {
    const val = Number(this.perfilForm?.get('radio')?.value || 10000);
    const min = 500;
    const max = 50000;
    return Math.min(100, Math.max(0, ((val - min) / (max - min)) * 100));
  }

  setQuickRadius(km: number): void {
    this.perfilForm.patchValue({ radio: km * 1000 });
  }

  onRadiusInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.perfilForm.patchValue({
      radio: Number(input.value)
    });
  }

  private async updateAddress(lat: number, lng: number): Promise<void> {
    if (!lat || !lng) return;
    this.currentAddress.set('Obteniendo dirección descriptiva...');
    try {
      const res = await this.locationService.reverse(lat, lng);
      this.currentAddress.set(res.display_name || `Ubicación: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    } catch {
      this.currentAddress.set(`Ubicación: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    }
  }

  private patchPerfilForm(): void {
    const session = this.usuario();
    const detalle = this.perfilDetalle();
    if (!session) return;

    const u = { ...session, ...(detalle ?? {}) };

    if (u.departamento && this.ubigeoData) {
      const dept = (this.ubigeoData as unknown as UbigeoData).reniec.find((i: UbigeoItem) => i.nombre === u.departamento && i.provincia === '00');
      if (dept) {
        const provs = (this.ubigeoData as unknown as UbigeoData).reniec
          .filter((i: UbigeoItem) => i.departamento === dept.departamento && i.provincia !== '00' && i.distrito === '00')
          .map((i: UbigeoItem) => ({ value: i.nombre, label: i.nombre }));
        this.provincias.set(provs);

        if (u.provincia) {
          const prov = (this.ubigeoData as unknown as UbigeoData).reniec.find((i: UbigeoItem) => 
            i.departamento === dept.departamento && i.nombre === u.provincia && i.distrito === '00'
          );
          if (prov) {
            const dists = (this.ubigeoData as unknown as UbigeoData).reniec
              .filter((i: UbigeoItem) => i.departamento === dept.departamento && i.provincia === prov.provincia && i.distrito !== '00')
              .map((i: UbigeoItem) => ({ value: i.nombre, label: i.nombre }));
            this.distritos.set(dists);
          }
        }
      }
    }

    this.perfilForm.patchValue({
      nombre: u.nombre || '',
      email: u.email || '',
      telefono: u.telefono || '',
      bio: u.bio || '',
      foto_perfil: u.foto_perfil || '',
      departamento: u.departamento || '',
      provincia: u.provincia || '',
      distrito: u.distrito || '',
      latitud: u.latitud !== undefined ? u.latitud : null,
      longitud: u.longitud !== undefined ? u.longitud : null,
      radio: u.radio !== undefined ? u.radio : 10000,
    });

    if (u.latitud && u.longitud) {
      this.updateAddress(Number(u.latitud), Number(u.longitud));
    }
  }

  setTab(tab: SettingsTab): void {
    this.activeTab.set(tab);
    this.clearMessages();
  }

  clearMessages(): void {
    this.saveSuccess.set(null);
    this.saveError.set(null);
  }

  // ── Foto de perfil (recorte y zoom) ────────────────────────────
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.pendingPhotoFile.set(file);
    this.isCropperOpen.set(true);
  }

  onPhotoCropCancelled(): void {
    this.isCropperOpen.set(false);
    this.pendingPhotoFile.set(null);
  }

  async onPhotoCropped(croppedFile: File): Promise<void> {
    this.isCropperOpen.set(false);
    this.pendingPhotoFile.set(null);

    // Preview local inmediata
    const reader = new FileReader();
    reader.onload = () => this.previewUrl.set(reader.result as string);
    reader.readAsDataURL(croppedFile);

    const user = this.usuario();
    if (!user) return;

    this.isUploadingPhoto.set(true);
    this.clearMessages();

    try {
      const url = await this.cloudinaryService.uploadImage(croppedFile, `usuarios/${user.id_usuario}/perfil`);
      this.perfilForm.patchValue({ foto_perfil: url });
      await this.userService.updateUsuario(user.id_usuario, { foto_perfil: url });
      this.authService.patchUsuario({ foto_perfil: url });
      await firstValueFrom(this.authService.refreshUser());
      this.previewUrl.set(null);
      this.saveSuccess.set('Foto de perfil actualizada correctamente.');
    } catch {
      this.saveError.set('No se pudo subir la foto. Inténtalo de nuevo.');
      this.previewUrl.set(null);
    } finally {
      this.isUploadingPhoto.set(false);
    }
  }

  // ── Guardar datos de perfil ─────────────────────────────────────
  async onSavePerfil(): Promise<void> {
    if (this.perfilForm.invalid) {
      this.perfilForm.markAllAsTouched();
      return;
    }

    const user = this.usuario();
    if (!user) return;

    const { foto_perfil, ...data } = this.perfilForm.value;

    // Si el nombre cambió, mostrar modal de advertencia primero
    if (data.nombre && data.nombre.trim() !== (user.nombre || '').trim()) {
      this.pendingPerfilData = data;
      this.mostrarModalNombre.set(true);
      return;
    }

    await this.guardarPerfilData(user.id_usuario, data);
  }

  async confirmarCambioNombre(): Promise<void> {
    const user = this.usuario();
    if (!user || !this.pendingPerfilData) return;
    this.mostrarModalNombre.set(false);
    await this.guardarPerfilData(user.id_usuario, this.pendingPerfilData);
    this.pendingPerfilData = null;
  }

  cancelarCambioNombre(): void {
    this.mostrarModalNombre.set(false);
    this.pendingPerfilData = null;
  }

  private async guardarPerfilData(idUsuario: string, data: any): Promise<void> {
    this.isSaving.set(true);
    this.clearMessages();

    try {
      if (data.latitud !== null && data.latitud !== undefined) {
        data.latitud = Number(data.latitud);
      }
      if (data.longitud !== null && data.longitud !== undefined) {
        data.longitud = Number(data.longitud);
      }
      if (data.radio !== null && data.radio !== undefined) {
        data.radio = Number(data.radio);
      }

      await this.userService.updateUsuario(idUsuario, data);
      this.authService.patchUsuario({
        ...(data.nombre ? { nombre: data.nombre } : {}),
        ...(data.email ? { email: data.email } : {}),
      });
      this.perfilDetalle.update((prev) => (prev ? { ...prev, ...data } : data));
      await firstValueFrom(this.authService.refreshUser());
      this.saveSuccess.set('Datos guardados correctamente.');
    } catch (err: any) {
      const msg = err?.error?.error || err?.message || 'No se pudieron guardar los cambios. Inténtalo de nuevo.';
      this.saveError.set(msg);
    } finally {
      this.isSaving.set(false);
    }
  }

  // ── Cambio de contraseña ────────────────────────────────────────
  async solicitarCodigoVerificacion(): Promise<void> {
    const user = this.usuario();
    if (!user || !user.email) {
      this.saveError.set('No se encontró un correo electrónico asociado a tu cuenta.');
      return;
    }

    this.enviandoCodigo.set(true);
    this.clearMessages();

    try {
      await firstValueFrom(this.authService.requestCode(user.email));
      this.codigoEnviado.set(true);
      this.saveSuccess.set('Se ha enviado un código de verificación de 6 dígitos a tu correo.');
    } catch (error: any) {
      const msg = error?.error?.message || error?.error?.error || 'Error al enviar el código de verificación.';
      this.saveError.set(msg);
    } finally {
      this.enviandoCodigo.set(false);
    }
  }

  async onSavePassword(): Promise<void> {
    if (this.seguridadForm.invalid) {
      this.seguridadForm.markAllAsTouched();
      return;
    }

    const user = this.usuario();
    if (!user || !user.email) return;

    this.isSaving.set(true);
    this.clearMessages();

    try {
      const { codigo_verificacion, password_nuevo } = this.seguridadForm.value;
      await firstValueFrom(
        this.authService.resetPassword({
          identifier: user.email,
          code: codigo_verificacion,
          new_password: password_nuevo
        })
      );
      this.saveSuccess.set('Contraseña actualizada correctamente.');
      this.seguridadForm.reset();
      this.codigoEnviado.set(false);
    } catch (error: any) {
      const msg = error?.error?.message || error?.error?.error || 'Error al actualizar la contraseña.';
      this.saveError.set(msg);
    } finally {
      this.isSaving.set(false);
    }
  }

  togglePasswordNuevo(): void {
    this.showPasswordNuevo.update(v => !v);
  }

  togglePasswordConfirmar(): void {
    this.showPasswordConfirmar.update(v => !v);
  }

  // ── Helpers ─────────────────────────────────────────────────────
  get currentPhotoSrc(): string {
    return this.previewUrl() || getAvatarUrl(this.usuario()?.nombre, this.usuario()?.foto_perfil, 128);
  }

  get charCount(): number {
    return this.perfilForm.get('bio')?.value?.length ?? 0;
  }

  getError(form: FormGroup, field: string): string {
    const ctrl = form.get(field);
    if (!ctrl?.touched || !ctrl.invalid) return '';
    if (ctrl.errors?.['required']) return 'Este campo es requerido.';
    if (ctrl.errors?.['email']) return 'Ingresa un email válido.';
    if (ctrl.errors?.['minlength']) return `Mínimo ${ctrl.errors['minlength'].requiredLength} caracteres.`;
    if (ctrl.errors?.['maxlength']) return `Máximo ${ctrl.errors['maxlength'].requiredLength} caracteres.`;
    return 'Valor inválido.';
  }
}
