import {
  Component,
  DestroyRef,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ModalComponent } from '../modal/modal';
import { ButtonComponent } from '../button/button';

@Component({
  selector: 'app-avatar-cropper-modal',
  standalone: true,
  imports: [ModalComponent, ButtonComponent],
  templateUrl: './avatar-cropper-modal.html',
  styleUrl: './avatar-cropper-modal.scss',
})
export class AvatarCropperModalComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly isOpen = input<boolean>(false);
  readonly imageFile = input<File | null>(null);
  readonly outputSize = input<number>(512);

  readonly cancelled = output<void>();
  readonly cropped = output<File>();

  readonly viewportSize = 200;
  readonly minZoom = 1;
  readonly maxZoom = 3;
  readonly zoomStep = 0.05;

  readonly imageSrc = signal<string | null>(null);
  readonly imageLoaded = signal<boolean>(false);
  readonly naturalWidth = signal<number>(0);
  readonly naturalHeight = signal<number>(0);

  readonly zoom = signal<number>(1);
  readonly offsetX = signal<number>(0);
  readonly offsetY = signal<number>(0);
  readonly isDragging = signal<boolean>(false);
  readonly isProcessing = signal<boolean>(false);

  private loadedImageEl: HTMLImageElement | null = null;
  private objectUrl: string | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private startOffsetX = 0;
  private startOffsetY = 0;

  private readonly onPointerMoveBound = (e: PointerEvent) => this.onPointerMove(e);
  private readonly onPointerUpBound = () => this.onPointerUp();

  readonly baseScale = computed<number>(() => {
    const w = this.naturalWidth();
    const h = this.naturalHeight();
    if (!w || !h) return 1;
    return Math.max(this.viewportSize / w, this.viewportSize / h);
  });

  readonly renderWidth = computed<number>(() => {
    return this.naturalWidth() * this.baseScale() * this.zoom();
  });

  readonly renderHeight = computed<number>(() => {
    return this.naturalHeight() * this.baseScale() * this.zoom();
  });

  readonly zoomPercent = computed<number>(() => Math.round(this.zoom() * 100));

  readonly zoomSliderProgress = computed<number>(() => {
    return ((this.zoom() - this.minZoom) / (this.maxZoom - this.minZoom)) * 100;
  });

  readonly imageTransform = computed<string>(() => {
    return `translate(calc(-50% + ${this.offsetX()}px), calc(-50% + ${this.offsetY()}px))`;
  });

  constructor() {
    effect(() => {
      const open = this.isOpen();
      const file = this.imageFile();

      if (!this.isBrowser) return;

      if (open && file) {
        this.loadFile(file);
      } else if (!open) {
        this.cleanupObjectUrl();
        this.imageLoaded.set(false);
        this.loadedImageEl = null;
      }
    });

    this.destroyRef.onDestroy(() => {
      this.cleanupObjectUrl();
      this.removeWindowListeners();
    });
  }

  private loadFile(file: File): void {
    this.cleanupObjectUrl();
    this.imageLoaded.set(false);
    this.zoom.set(1);
    this.offsetX.set(0);
    this.offsetY.set(0);
    this.isProcessing.set(false);

    const url = URL.createObjectURL(file);
    this.objectUrl = url;
    this.imageSrc.set(url);
  }

  onImageLoad(event: Event): void {
    const img = event.target as HTMLImageElement;
    this.loadedImageEl = img;
    this.naturalWidth.set(img.naturalWidth || 1);
    this.naturalHeight.set(img.naturalHeight || 1);
    this.zoom.set(1);
    this.offsetX.set(0);
    this.offsetY.set(0);
    this.imageLoaded.set(true);
  }

  onZoomInput(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.applyZoom(value);
  }

  stepZoom(delta: number): void {
    this.applyZoom(this.zoom() + delta);
  }

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.12 : -0.12;
    this.applyZoom(this.zoom() + delta);
  }

  resetCrop(): void {
    this.zoom.set(1);
    this.offsetX.set(0);
    this.offsetY.set(0);
  }

  onPointerDown(event: PointerEvent): void {
    if (!this.isBrowser || !this.imageLoaded()) return;
    event.preventDefault();
    this.isDragging.set(true);
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.startOffsetX = this.offsetX();
    this.startOffsetY = this.offsetY();

    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true });
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.isDragging()) return;
    const dx = event.clientX - this.dragStartX;
    const dy = event.clientY - this.dragStartY;
    const clamped = this.clampOffsets(this.startOffsetX + dx, this.startOffsetY + dy, this.zoom());
    this.offsetX.set(clamped.x);
    this.offsetY.set(clamped.y);
  }

  private onPointerUp(): void {
    if (!this.isDragging()) return;
    this.isDragging.set(false);
    this.removeWindowListeners();
  }

  private applyZoom(nextZoom: number): void {
    const clampedZoom = Math.min(this.maxZoom, Math.max(this.minZoom, Number(nextZoom.toFixed(2))));
    const prevZoom = this.zoom();
    const ratio = prevZoom > 0 ? clampedZoom / prevZoom : 1;
    const clamped = this.clampOffsets(
      this.offsetX() * ratio,
      this.offsetY() * ratio,
      clampedZoom,
    );
    this.zoom.set(clampedZoom);
    this.offsetX.set(clamped.x);
    this.offsetY.set(clamped.y);
  }

  private clampOffsets(x: number, y: number, zoomVal: number): { x: number; y: number } {
    const w = this.naturalWidth() * this.baseScale() * zoomVal;
    const h = this.naturalHeight() * this.baseScale() * zoomVal;
    const maxX = Math.max(0, (w - this.viewportSize) / 2);
    const maxY = Math.max(0, (h - this.viewportSize) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  }

  handleCancel(): void {
    if (this.isProcessing()) return;
    this.cancelled.emit();
  }

  async handleConfirm(): Promise<void> {
    if (!this.isBrowser || !this.loadedImageEl || !this.imageLoaded() || this.isProcessing()) {
      return;
    }

    this.isProcessing.set(true);

    try {
      const size = this.outputSize();
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No se pudo inicializar el lienzo de recorte.');

      const scale = this.baseScale() * this.zoom();
      const renderW = this.naturalWidth() * scale;
      const renderH = this.naturalHeight() * scale;

      const cropXRender = (renderW - this.viewportSize) / 2 - this.offsetX();
      const cropYRender = (renderH - this.viewportSize) / 2 - this.offsetY();

      const sx = cropXRender / scale;
      const sy = cropYRender / scale;
      const sSize = this.viewportSize / scale;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(this.loadedImageEl, sx, sy, sSize, sSize, 0, 0, size, size);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.92),
      );
      if (!blob) throw new Error('No se pudo generar la imagen recortada.');

      const originalName = this.imageFile()?.name?.replace(/\.[^.]+$/, '') || 'avatar';
      const croppedFile = new File([blob], `${originalName}-avatar.jpg`, {
        type: 'image/jpeg',
      });

      this.cropped.emit(croppedFile);
    } catch (err) {
      console.error('Error al recortar avatar:', err);
    } finally {
      this.isProcessing.set(false);
    }
  }

  private removeWindowListeners(): void {
    if (!this.isBrowser) return;
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
  }

  private cleanupObjectUrl(): void {
    if (this.objectUrl && this.isBrowser) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.imageSrc.set(null);
  }
}
