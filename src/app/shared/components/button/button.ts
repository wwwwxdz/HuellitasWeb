import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export type ButtonVariant = 'primary' | 'outline' | 'secondary' | 'subtle';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonShape = 'rounded' | 'pill' | 'circle';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './button.html',
  styleUrl: './button.scss',
  host: {
    '[class.btn-host--block]': 'fullWidth() && shape() !== "circle"',
  },
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input<boolean>(false);
  readonly selected = input<boolean>(false);
  readonly loading = input<boolean>(false);
  readonly size = input<ButtonSize>('md');
  readonly shape = input<ButtonShape>('pill');
  readonly fullWidth = input<boolean>(false);

  /** Icono opcional: acepta nombre de Material Icon ('calendar_today') o ruta de imagen ('/icons/calendar.svg') */
  readonly icon = input<string | undefined>(undefined);
  readonly iconPosition = input<'left' | 'right'>('left');

  readonly btnClick = output<MouseEvent>();

  /** Detecta si el input [icon] es una ruta de archivo o URL */
  readonly isImageIcon = computed(() => {
    const val = this.icon();
    return !!val && (val.includes('/') || val.includes('.'));
  });

  /** Clases BEM computadas dinámicamente */
  readonly buttonClasses = computed(() => [
    'btn',
    `btn--${this.variant()}`,
    `btn--${this.size()}`,
    `btn--${this.shape()}`,
    this.fullWidth() && this.shape() !== 'circle' ? 'btn--block' : '',
    this.selected() ? 'btn--selected' : '',
  ]);

  onClick(event: MouseEvent): void {
    if (!this.disabled() && !this.loading()) {
      this.btnClick.emit(event);
    }
  }
}