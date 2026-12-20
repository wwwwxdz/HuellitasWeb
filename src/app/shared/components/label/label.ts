import { Component, input } from '@angular/core';

@Component({
  selector: 'app-label',
  standalone: true,
  imports: [],
  template: `
    <label [attr.for]="forId()" class="custom-label">
      <ng-content></ng-content>
      @if (required()) {
        <span class="required-indicator">*</span>
      }
    </label>
  `,
  styles: [
    `
      .custom-label {
        font-family: var(--font-main), sans-serif;
        font-size: 1.4rem;
        font-weight: 600;
        line-height: 1.8rem;
        color: var(--NeutralForeground1-Rest);
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        margin-bottom: 0.6rem;
        user-select: none;
        transition: color 0.2s ease;
      }

      .required-indicator {
        color: var(--danger-text);
        font-weight: 700;
      }
    `,
  ],
})
export class LabelComponent {
  forId = input<string>('');
  required = input<boolean>(false);
}
