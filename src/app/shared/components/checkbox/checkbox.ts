import { Component, input, model } from '@angular/core';

@Component({
  selector: 'app-checkbox',
  standalone: true,
  imports: [],
  template: `
    <div
      class="checkbox-wrapper"
      [class.disabled]="disabled()"
      (click)="toggle()"
      (keydown.space)="toggle()"
      (keydown.enter)="toggle()"
      tabindex="0"
      role="checkbox"
      [attr.aria-checked]="value()"
      [attr.aria-disabled]="disabled()"
    >
      <div class="checkbox-box" [class.checked]="value()">
        @if (value()) {
          <i class="material-icons check-icon">check</i>
        }
      </div>
      <span class="checkbox-label">
        <ng-content></ng-content>
      </span>
    </div>
  `,
  styles: [
    `
      .checkbox-wrapper {
        display: inline-flex;
        align-items: center;
        gap: 0.8rem;
        cursor: pointer;
        user-select: none;
        outline: none;
        transition: opacity 0.2s ease;
        padding: 0.2rem 0;
        border-radius: var(--CornerRadius-40);

        &:focus-visible {
          .checkbox-box {
            border-color: var(--BrandBackground4-Rest);
            box-shadow: 0 0 0 3px rgba(229, 119, 0, 0.16);
          }
        }

        &.disabled {
          opacity: 0.5;
          cursor: not-allowed;
          pointer-events: none;
        }
      }

      .checkbox-box {
        width: 1.8rem;
        height: 1.8rem;
        border-radius: var(--CornerRadius-40);
        border: 1.5px solid var(--NeutralStroke3-Rest);
        background-color: var(--Colors-Neutral-White);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
        box-sizing: border-box;
        flex-shrink: 0;

        .checkbox-wrapper:hover & {
          border-color: var(--BrandBackground4-Rest);
        }

        &.checked {
          background-color: var(--BrandBackground4-Rest);
          border-color: var(--BrandBackground4-Rest);
        }
      }

      .check-icon {
        font-size: 1.3rem;
        color: var(--NeutralForegroundOnBrand-Rest);
        font-weight: 700;
        animation: scaleIn 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
      }

      .checkbox-label {
        font-family: var(--font-main), sans-serif;
        font-size: 1.4rem;
        font-weight: 400;
        color: var(--NeutralForeground1-Rest);
        transition: color 0.2s ease;
      }

      @keyframes scaleIn {
        from {
          transform: scale(0);
          opacity: 0;
        }
        to {
          transform: scale(1);
          opacity: 1;
        }
      }
    `,
  ],
})
export class CheckboxComponent {
  value = model<boolean>(false);
  disabled = input<boolean>(false);

  toggle(): void {
    if (this.disabled()) return;
    this.value.set(!this.value());
  }
}
