import { Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';

export type InputVariant = 'default' | 'neutral';
export type InputShape = 'rounded' | 'pill';

@Component({
  selector: 'app-input',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './input.html',
  styleUrl: './input.scss',
})
export class InputComponent {
  readonly value = model<string>('');
  readonly type = input<string>('text');
  readonly placeholder = input<string>('');
  readonly ariaLabel = input<string>('');
  readonly variant = input<InputVariant>('default');
  readonly shape = input<InputShape>('rounded');
  readonly disabled = input<boolean>(false);
  readonly required = input<boolean>(false);
}
