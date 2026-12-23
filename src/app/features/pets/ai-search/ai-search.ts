import { Component, HostListener, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Navbar } from '../../../shared/components/navbar/navbar';
import { Footer } from '../../../shared/components/footer/footer';
import { InputComponent } from '../../../shared/components/input/input';
import { Select, SelectOption } from '../../../shared/components/select/select';
import { LabelComponent } from '../../../shared/components/label/label';
import { CheckboxComponent } from '../../../shared/components/checkbox/checkbox';
import { ButtonComponent } from '../../../shared/components/button/button';
import { PetCardBadgeComponent } from '../../../shared/components/pet-card-badge/pet-card-badge';
import { PetService } from '../../../core/services/pet.service';
import { Especie } from '../../../core/models/pet.model';
import {
  CoincidenciaIA,
  CuotaIA,
  IAService,
} from '../../../core/services/ia.service';

interface UploadedQueryPhoto {
  file: File;
  previewUrl: string;
}

@Component({
  selector: 'app-ai-search',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    Navbar,
    Footer,
    InputComponent,
    Select,
    LabelComponent,
    CheckboxComponent,
    ButtonComponent,
    PetCardBadgeComponent,
  ],
  templateUrl: './ai-search.html',
  styleUrl: './ai-search.scss',
})
export class AiSearchComponent implements OnInit {
  private readonly iaService = inject(IAService);
  private readonly petService = inject(PetService);

  readonly maxPhotos = 3;
  readonly modeloOptions: SelectOption[] = [
    { value: 'dinov2-base-fp32-onnx', label: 'DINOv2-base FP32 (768d — Mayor precisión)' },
    { value: 'dinov2-small-fp32-onnx', label: 'DINOv2-small FP32 (384d — Más rápido)' },
  ];

  readonly estadoOptions: SelectOption[] = [
    { value: '2', label: 'Perdidos' },
    { value: '1', label: 'Encontrados' },
    { value: '3', label: 'Avistados' },
    { value: '5', label: 'En adopción' },
  ];

  especies = signal<Especie[]>([]);
  readonly especieOptions = computed<SelectOption[]>(() =>
    this.especies().map((esp) => ({
      value: esp.id_especie,
      label: esp.nombre,
      ...(esp.icono_url ? { iconUrl: esp.icono_url } : {}),
    })),
  );
  cuota = signal<CuotaIA | null>(null);

  // Soporte multi-foto (hasta 3 imágenes a la vez)
  photos = signal<UploadedQueryPhoto[]>([]);
  imageUrlInput = signal<string>('');
  isDragging = signal<boolean>(false);

  // Filtros
  selectedModelo = signal<string>('dinov2-base-fp32-onnx');
  selectedEspecie = signal<string>('');
  selectedEstado = signal<string>('');
  usarVlm = signal<boolean>(false);

  // Resultados
  loading = signal<boolean>(false);
  errorMsg = signal<string | null>(null);
  coincidencias = signal<CoincidenciaIA[]>([]);
  metaInfo = signal<{ modelo: string; elapsedMs: number; fotosEvaluadas: number } | null>(null);
  searched = signal<boolean>(false);

  async ngOnInit(): Promise<void> {
    try {
      const esp = await this.petService.getEspecies();
      this.especies.set(esp || []);
    } catch {
      // Silencioso si no cargan catálogos
    }
    await this.cargarCuota();
  }

  async cargarCuota(): Promise<void> {
    try {
      const c = await this.iaService.getCuota();
      this.cuota.set(c);
    } catch {
      // Usuario puede no tener cuota creada aún
    }
  }

  @HostListener('window:paste', ['$event'])
  onWindowPaste(event: ClipboardEvent): void {
    const activeTag = (document.activeElement?.tagName || '').toUpperCase();
    const items = Array.from(event.clipboardData?.items || []);
    const imageItems = items.filter((i) => i.type && i.type.startsWith('image/'));

    if (imageItems.length > 0) {
      event.preventDefault();
      const files: File[] = [];
      for (const item of imageItems) {
        const blob = item.getAsFile();
        if (blob) {
          const ext = (blob.type.split('/')[1] || 'png').split(';')[0];
          files.push(new File([blob], `pegada-${Date.now()}.${ext}`, { type: blob.type }));
        }
      }
      this.addFiles(files);
      return;
    }

    if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA') {
      const text = (event.clipboardData?.getData('text') || '').trim();
      if (text.startsWith('http://') || text.startsWith('https://')) {
        event.preventDefault();
        this.imageUrlInput.set(text);
        this.clearFiles();
      }
    }
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.addFiles(Array.from(input.files));
    }
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(): void {
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const files = Array.from(event.dataTransfer?.files || []).filter((f) =>
      f.type.startsWith('image/'),
    );
    if (files.length > 0) {
      this.addFiles(files);
    }
  }

  addFiles(files: File[]): void {
    const current = this.photos();
    const remaining = this.maxPhotos - current.length;
    if (remaining <= 0) {
      this.errorMsg.set(`Puedes subir hasta ${this.maxPhotos} fotos a la vez.`);
      return;
    }

    const toAdd = files.slice(0, remaining).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    this.photos.set([...current, ...toAdd]);
    this.imageUrlInput.set('');
    this.errorMsg.set(null);
  }

  removePhoto(index: number): void {
    const list = this.photos();
    const target = list[index];
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }
    this.photos.set(list.filter((_, i) => i !== index));
  }

  clearFiles(): void {
    this.photos().forEach((p) => URL.revokeObjectURL(p.previewUrl));
    this.photos.set([]);
  }

  limpiar(): void {
    this.clearFiles();
    this.imageUrlInput.set('');
    this.coincidencias.set([]);
    this.metaInfo.set(null);
    this.searched.set(false);
    this.errorMsg.set(null);
  }

  async buscar(): Promise<void> {
    const files = this.photos();
    const url = this.imageUrlInput().trim();

    if (files.length === 0 && !url) {
      this.errorMsg.set('Sube al menos una foto (hasta 3), pégala con Ctrl+V o ingresa una URL.');
      return;
    }

    const estadoNum = Number(this.selectedEstado());
    const filtros = {
      id_especie: this.selectedEspecie() || undefined,
      estados: estadoNum > 0 ? [estadoNum] : undefined,
      limite: 10,
      umbral_similitud: 0.30,
      usar_vlm: this.usarVlm(),
      modelo: this.selectedModelo(),
    };

    this.loading.set(true);
    this.errorMsg.set(null);

    try {
      const merged = new Map<string, CoincidenciaIA>();
      let lastModel = this.selectedModelo();
      let totalMs = 0;

      if (files.length > 0) {
        for (const item of files) {
          const res = await this.iaService.compararPorArchivo(item.file, filtros);
          lastModel = res.modelo;
          totalMs += res.elapsed_ms;
          for (const match of res.coincidencias || []) {
            const prev = merged.get(match.id_reporte_mascota);
            if (!prev || match.coseno > prev.coseno) {
              merged.set(match.id_reporte_mascota, match);
            }
          }
        }
      } else {
        const res = await this.iaService.compararPorUrl(url, filtros);
        lastModel = res.modelo;
        totalMs = res.elapsed_ms;
        for (const match of res.coincidencias || []) {
          merged.set(match.id_reporte_mascota, match);
        }
      }

      const sorted = Array.from(merged.values()).sort((a, b) => b.coseno - a.coseno);
      this.coincidencias.set(sorted);
      this.metaInfo.set({
        modelo: lastModel,
        elapsedMs: totalMs,
        fotosEvaluadas: files.length > 0 ? files.length : 1,
      });
      this.searched.set(true);
      await this.cargarCuota();
    } catch (err: any) {
      this.errorMsg.set(
        err?.error?.error || err?.message || 'Error al consultar la búsqueda visual por IA.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  estadoLabel(estado: number): string {
    switch (estado) {
      case 1: return 'Encontrado';
      case 2: return 'Perdido';
      case 3: return 'Avistado';
      case 4: return 'Reunido';
      case 5: return 'Adopción';
      default: return 'Reporte';
    }
  }
}
