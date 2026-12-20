import { Component, input, output } from '@angular/core';

export type BackButtonVariant = 'translucent' | 'neutral';
export type BackButtonSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'app-back-button',
  standalone: true,
  imports: [],
  templateUrl: './back-button.html',
  styleUrl: './back-button.scss',
})
export class BackButtonComponent {
  readonly ariaLabel = input<string>('Volver');
  readonly icon = input<string>('chevron_left');
  readonly variant = input<BackButtonVariant>('translucent');
  readonly size = input<BackButtonSize>('md');
  readonly disabled = input<boolean>(false);

  readonly backClick = output<MouseEvent>();

  onClick(event: MouseEvent): void {
    if (!this.disabled()) {
      this.backClick.emit(event);
    }
  }
}
