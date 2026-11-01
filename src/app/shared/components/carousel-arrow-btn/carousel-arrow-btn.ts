import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-carousel-arrow-btn',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './carousel-arrow-btn.html',
  styleUrl: './carousel-arrow-btn.scss',
})
export class CarouselArrowBtnComponent {
  /** Dirección de la flecha: 'prev' | 'next' */
  readonly direction = input.required<'prev' | 'next'>();

  /** Etiqueta accesible (aria-label) */
  readonly ariaLabel = input<string>('');

  /** Si el botón está deshabilitado */
  readonly disabled = input<boolean>(false);

  /** Evento emitido al hacer clic */
  readonly clicked = output<void>();

  onClick(event: MouseEvent): void {
    event.stopPropagation();
    if (!this.disabled()) {
      this.clicked.emit();
    }
  }
}
