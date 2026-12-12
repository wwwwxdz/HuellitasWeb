import {
  Directive,
  ElementRef,
  inject,
  input,
  output,
  NgZone,
  OnInit,
  OnDestroy,
} from '@angular/core';

/**
 * Directiva reutilizable para convertir cualquier contenedor con scroll horizontal
 * en un track arrastrable con el mouse (Drag-to-Scroll).
 *
 * Previene:
 * 1. El drag nativo de imágenes (`dragstart`) que congela el estado de "presionado".
 * 2. Clics accidentales en enlaces/botones al soltar después de un arrastre.
 * 3. Pérdida del puntero cuando el mouse se suelta fuera del contenedor (`window:pointerup`).
 *
 * Uso:
 * `<div class="track" appDragScroll [sensitivity]="1.3" (hasDragged)="onDragged($event)">...</div>`
 */
@Directive({
  selector: '[appDragScroll]',
  standalone: true,
  host: {
    '[class.is-draggable]': 'enabled()',
    '[class.is-dragging]': 'isDragging',
  },
})
export class DragScrollDirective implements OnInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);

  /** Si la funcionalidad de arrastre está habilitada */
  readonly enabled = input<boolean>(true);

  /** Multiplicador de velocidad/sensibilidad del arrastre */
  readonly sensitivity = input<number>(1.2);

  /** Umbral en píxeles para considerar que fue un arrastre y no un clic */
  readonly threshold = input<number>(6);

  /** Emite true cuando el usuario realizó un arrastre real, false al iniciar */
  readonly hasDragged = output<boolean>();

  protected isDragging = false;
  private startX = 0;
  private scrollLeftStart = 0;
  private draggedDistance = 0;

  private unlistenPointerDown?: () => void;
  private unlistenPointerMove?: () => void;
  private unlistenPointerUp?: () => void;
  private unlistenPointerCancel?: () => void;
  private unlistenDragStart?: () => void;
  private unlistenClickCapture?: () => void;

  ngOnInit(): void {
    const target = this.el.nativeElement;

    // Ejecutar listeners fuera de Angular zone para evitar Change Detection innecesario en cada pixel
    this.ngZone.runOutsideAngular(() => {
      const onPointerDown = (e: PointerEvent) => this.handlePointerDown(e);
      const onDragStart = (e: DragEvent) => e.preventDefault(); // Evita que el navegador intente arrastrar imágenes nativamente

      target.addEventListener('pointerdown', onPointerDown);
      target.addEventListener('dragstart', onDragStart);

      this.unlistenPointerDown = () => target.removeEventListener('pointerdown', onPointerDown);
      this.unlistenDragStart = () => target.removeEventListener('dragstart', onDragStart);
    });
  }

  ngOnDestroy(): void {
    this.cleanupGlobalListeners();
    this.unlistenPointerDown?.();
    this.unlistenDragStart?.();
  }

  private handlePointerDown(e: PointerEvent): void {
    if (!this.enabled()) return;
    // Solo clic izquierdo o toque primario
    if (e.button !== 0) return;

    const target = this.el.nativeElement;
    this.isDragging = true;
    this.draggedDistance = 0;
    this.startX = e.pageX;
    this.scrollLeftStart = target.scrollLeft;

    // Adjuntar listeners globales de movimiento y soltado
    const onPointerMove = (ev: PointerEvent) => this.handlePointerMove(ev);
    const onPointerUp = (ev: PointerEvent) => this.handlePointerUp(ev);

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    this.unlistenPointerMove = () => window.removeEventListener('pointermove', onPointerMove);
    this.unlistenPointerUp = () => {
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.isDragging) return;

    const deltaX = (e.pageX - this.startX) * this.sensitivity();
    this.draggedDistance = Math.abs(e.pageX - this.startX);

    if (this.draggedDistance > this.threshold()) {
      e.preventDefault();
      const target = this.el.nativeElement;
      if (!target.hasPointerCapture?.(e.pointerId)) {
        target.setPointerCapture?.(e.pointerId);
      }
      target.scrollLeft = this.scrollLeftStart - deltaX;
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.isDragging) return;

    this.isDragging = false;
    const target = this.el.nativeElement;
    if (target.hasPointerCapture?.(e.pointerId)) {
      target.releasePointerCapture?.(e.pointerId);
    }

    const didDrag = this.draggedDistance > this.threshold();

    // Si efectivamente arrastró, capturar y bloquear el siguiente click para evitar abrir tarjetas o botones
    if (didDrag) {
      const clickBlocker = (clickEvent: MouseEvent) => {
        clickEvent.stopPropagation();
        clickEvent.preventDefault();
        target.removeEventListener('click', clickBlocker, true);
      };
      target.addEventListener('click', clickBlocker, true);
      setTimeout(() => target.removeEventListener('click', clickBlocker, true), 100);
    }

    this.ngZone.run(() => {
      this.hasDragged.emit(didDrag);
    });

    this.cleanupGlobalListeners();
  }

  private cleanupGlobalListeners(): void {
    this.unlistenPointerMove?.();
    this.unlistenPointerUp?.();
    this.unlistenPointerMove = undefined;
    this.unlistenPointerUp = undefined;
  }
}
