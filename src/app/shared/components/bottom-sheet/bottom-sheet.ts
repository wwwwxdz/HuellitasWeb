import {
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-bottom-sheet',
  standalone: true,
  templateUrl: './bottom-sheet.html',
  styleUrl: './bottom-sheet.scss',
})
export class BottomSheetComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly isOpen = input<boolean>(false);
  readonly maxWidth = input<string>('68rem');
  readonly height = input<string>('48rem');
  readonly ariaLabelledBy = input<string>('');

  readonly closed = output<void>();

  readonly isDragging = signal<boolean>(false);
  readonly isExpanded = signal<boolean>(false);
  readonly dragOffsetY = signal<number>(0);

  private startY = 0;
  private startTime = 0;
  private prevOverflow = '';
  private scrollLocked = false;

  private readonly onPointerMoveBound = (e: PointerEvent) => this.onPointerMove(e);
  private readonly onPointerUpBound = (e: PointerEvent) => this.onPointerUp(e);

  constructor() {
    effect(() => {
      if (!this.isBrowser) return;
      if (this.isOpen()) {
        this.lockBodyScroll();
        this.isExpanded.set(false);
        this.dragOffsetY.set(0);
        this.isDragging.set(false);
      } else {
        this.unlockBodyScroll();
      }
    });

    this.destroyRef.onDestroy(() => {
      this.unlockBodyScroll();
      this.removeWindowListeners();
    });
  }

  onBackdropClick(): void {
    this.closed.emit();
  }

  onDragStart(event: PointerEvent): void {
    if (!this.isBrowser) return;
    // Solo activar drag en tablet/mobile (<= 920px) y evitar botones interactivos
    if (window.innerWidth > 920) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea')) return;

    this.isDragging.set(true);
    this.startY = event.clientY;
    this.startTime = performance.now();
    this.dragOffsetY.set(0);

    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true });
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.isDragging()) return;
    const delta = event.clientY - this.startY;
    // Hacia abajo sigue 1:1; hacia arriba aplica resistencia suave si ya está expandido
    if (delta < 0) {
      const resistance = this.isExpanded() ? 0.2 : 0.45;
      this.dragOffsetY.set(Math.max(delta * resistance, -80));
    } else {
      this.dragOffsetY.set(delta);
    }
  }

  private onPointerUp(event: PointerEvent): void {
    if (!this.isDragging()) return;
    this.removeWindowListeners();

    const delta = event.clientY - this.startY;
    const elapsed = Math.max(performance.now() - this.startTime, 1);
    const velocity = delta / elapsed; // px/ms

    this.isDragging.set(false);
    this.dragOffsetY.set(0);

    // Arrastró hacia arriba → expandir
    if (delta < -50 || velocity < -0.45) {
      this.isExpanded.set(true);
      return;
    }

    // Arrastró hacia abajo con fuerza o distancia suficiente → colapsar o cerrar
    if (this.isExpanded() && delta > 45 && delta < 150 && velocity < 0.65) {
      this.isExpanded.set(false);
      return;
    }

    if (delta > 100 || velocity > 0.55) {
      this.closed.emit();
    }
  }

  private removeWindowListeners(): void {
    if (!this.isBrowser) return;
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
  }

  private lockBodyScroll(): void {
    if (!this.isBrowser || this.scrollLocked) return;
    this.prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    this.scrollLocked = true;
  }

  private unlockBodyScroll(): void {
    if (!this.isBrowser || !this.scrollLocked) return;
    document.body.style.overflow = this.prevOverflow;
    this.scrollLocked = false;
  }
}
