import {
  Component,
  input,
  model,
  HostListener,
  ElementRef,
  inject,
  signal,
  computed,
  viewChild,
  effect,
} from '@angular/core';
import { FormsModule } from '@angular/forms';

export interface SelectOption {
  value: string;
  label: string;
  hex?: string;
  iconUrl?: string;
}

@Component({
  selector: 'app-select',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div 
      class="select-container"
      [class.active-dropdown]="isOpen()"
      [attr.id]="id()"
    >
      <!-- Botón principal del selector -->
      <div
        (click)="toggleOpen()"
        class="select-button"
        [class.open]="isOpen()"
        [class.disabled]="disabled()"
      >
        <div style="display: flex; align-items: center; gap: 8px;">
          @if (selectedOption?.iconUrl) {
            <span
              class="option-icon"
              [style.--icon-url]="'url(' + selectedOption?.iconUrl + ')'"
              aria-hidden="true"
            ></span>
          } @else if (selectedOption?.hex) {
            <span
              class="color-swatch"
              [style.backgroundColor]="selectedOption?.hex"
            ></span>
          }
          <span>{{ displayLabel }}</span>
        </div>
        <i
          class="material-icons dropdown-arrow"
          [class.open]="isOpen()"
        >
          expand_more
        </i>
      </div>

      <!-- Lista de opciones desplegable personalizada -->
      @if (isOpen() && !disabled()) {
        <div class="select-dropdown-wrapper">
          @if (searchable()) {
            <div class="select-search-box">
              <i class="material-icons search-icon">search</i>
              <input
                #searchInput
                type="text"
                class="select-search-input"
                [placeholder]="searchPlaceholder()"
                [ngModel]="searchQuery()"
                (ngModelChange)="searchQuery.set($event)"
                (click)="$event.stopPropagation()"
                (keydown.escape)="closeDropdown()"
              />
              @if (searchQuery()) {
                <i class="material-icons clear-icon" (click)="clearSearch($event)">close</i>
              }
            </div>
          }
          <ul class="select-dropdown" [class.has-search]="searchable()">
            @if (placeholder() && !searchQuery()) {
              <li
                (click)="handleSelect('')"
                class="select-option placeholder-option"
              >
                {{ placeholder() }}
              </li>
            }
            @for (opt of filteredOptions(); track opt.value) {
              <li
                (click)="handleSelect(opt.value)"
                class="select-option"
                [class.selected]="opt.value === value()"
              >
                <div style="display: flex; align-items: center; gap: 8px;">
                  @if (opt.iconUrl) {
                    <span
                      class="option-icon"
                      [style.--icon-url]="'url(' + opt.iconUrl + ')'"
                      aria-hidden="true"
                    ></span>
                  } @else if (opt.hex) {
                    <span
                      class="color-swatch"
                      [style.backgroundColor]="opt.hex"
                    ></span>
                  }
                  <span>{{ opt.label }}</span>
                </div>
                @if (opt.value === value()) {
                  <i class="material-icons select-option__check" aria-hidden="true">
                    check
                  </i>
                }
              </li>
            } @empty {
              <li class="select-option no-results">
                No se encontraron resultados
              </li>
            }
          </ul>
        </div>
      }
    </div>
  `,
  styles: [`
    .select-container {
      position: relative;
      width: 100%;
      font-family: var(--font-main), sans-serif;
      user-select: none;
      z-index: 10; /* z-index base */

      &.active-dropdown {
        z-index: 2000 !important; /* Eleva el select abierto sobre sus hermanos */
      }
    }

    .color-swatch {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      border: 1px solid var(--NeutralStroke3-Rest);
      display: inline-block;
      flex-shrink: 0;
      box-sizing: border-box;
    }

    .option-icon {
      width: 1.8rem;
      height: 1.8rem;
      display: inline-block;
      flex-shrink: 0;
      background-color: currentColor;
      -webkit-mask: var(--icon-url) no-repeat center / contain;
      mask: var(--icon-url) no-repeat center / contain;
    }

    .select-button {
      width: 100%;
      min-height: 4rem;
      padding: 0.8rem 4rem 0.8rem 1.6rem;
      border-radius: var(--CornerRadius-80);
      background-color: var(--NeutralBackground1-Rest);
      color: var(--NeutralForeground1-Rest);
      font-size: 1.4rem;
      font-weight: 500;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-sizing: border-box;
      transition: all 0.2s ease;
      border: 1px solid var(--NeutralStroke3-Rest);
      cursor: pointer;

      :host-context(body[data-theme="dark"]) & {
        background-color: var(--NeutralBackground2-Rest);
        border-color: var(--NeutralStroke2-Rest);
      }

      &.open {
        border-color: var(--BrandBackground4-Rest);
        box-shadow: 0 0 0 3px rgba(229, 119, 0, 0.12);
      }

      &.disabled {
        cursor: not-allowed;
        opacity: 0.5;
        pointer-events: none;
        background-color: var(--NeutralBackground4-Rest) !important;
        border-color: var(--NeutralStroke2-Rest) !important;
        color: var(--NeutralForegroundDisabled-Rest) !important;

        .dropdown-arrow {
          opacity: 0.5;
        }
      }
    }

    .dropdown-arrow {
      position: absolute;
      right: 1.4rem;
      top: 50%;
      transform: translateY(-50%);
      transition: transform 0.2s ease;
      color: var(--NeutralForeground3-Rest);
      pointer-events: none;

      &.open {
        transform: translateY(-50%) rotate(180deg);
      }
    }

    .select-dropdown-wrapper {
      position: absolute;
      top: calc(100% + 0.6rem);
      left: 0;
      width: 100%;
      background-color: var(--NeutralBackground2-Rest);
      border: 1px solid var(--NeutralStroke2-Rest);
      border-radius: var(--CornerRadius-120);
      box-shadow: 0 12px 28px rgba(17, 21, 0, 0.16);

      :host-context(body[data-theme="dark"]) & {
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
      }
      z-index: 99999 !important;
      padding: 0.6rem;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }

    .select-search-box {
      position: relative;
      display: flex;
      align-items: center;
      padding: 0.6rem 1rem 0.8rem 1rem;
      border-bottom: 1px solid var(--NeutralStroke2-Rest);

      .search-icon {
        position: absolute;
        left: 1.4rem;
        font-size: 1.6rem;
        color: var(--NeutralForeground3-Rest);
        pointer-events: none;
      }

      .clear-icon {
        position: absolute;
        right: 1.4rem;
        font-size: 1.4rem;
        color: var(--NeutralForeground3-Rest);
        cursor: pointer;
        &:hover {
          color: var(--NeutralForeground1-Rest);
        }
      }

      .select-search-input {
        width: 100%;
        padding: 0.6rem 3rem;
        border-radius: 0;
        border: none;
        background: transparent;
        color: var(--NeutralForeground1-Rest);
        font-size: 1.4rem;
        outline: none;

        &:focus {
          border-color: transparent;
          box-shadow: none;
        }
      }
    }

    .select-dropdown {
      margin: 0;
      padding: 0;
      list-style: none;
      max-height: 22rem;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .select-option {
      min-height: 3.6rem;
      padding: 0.6rem 1.2rem;
      border-radius: var(--CornerRadius-80);
      font-size: 1.4rem;
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-sizing: border-box;
      color: var(--NeutralForeground1-Rest);
      background-color: transparent;

      .select-option__check {
        font-size: 1.6rem;
        color: var(--BrandBackground4-Rest);
      }

      &.selected {
        color: var(--BrandForeground3-Rest);
        background-color: var(--NeutralBackground5-Rest);
        font-weight: 600;
      }

      &.placeholder-option {
        color: var(--NeutralForeground3-Rest);
      }

      &.no-results {
        color: var(--NeutralForeground3-Rest);
        font-size: 1.3rem;
        cursor: default;
        justify-content: center;
        &:hover {
          background-color: transparent;
          color: var(--NeutralForeground3-Rest);
        }
      }

      &:hover:not(.no-results) {
        background-color: var(--NeutralBackground5-Rest);
        color: var(--NeutralForeground1-Rest);
      }
    }
  `]
})
export class Select {
  private readonly elRef = inject(ElementRef);

  options = input<SelectOption[]>([]);
  value = model<string>('');
  placeholder = input<string>('');
  disabled = input<boolean>(false);
  id = input<string>('');
  searchable = input<boolean>(false);
  searchPlaceholder = input<string>('Buscar...');

  isOpen = signal<boolean>(false);
  searchQuery = signal<string>('');
  private readonly searchInputRef = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  constructor() {
    effect(() => {
      if (this.isOpen() && this.searchable()) {
        const inputEl = this.searchInputRef()?.nativeElement;
        if (inputEl) {
          queueMicrotask(() => inputEl.focus());
        }
      }
    });
  }

  filteredOptions = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    if (!query) return this.options();
    return this.options().filter(opt => opt.label.toLowerCase().includes(query));
  });

  get selectedOption(): SelectOption | undefined {
    return this.options().find((opt) => opt.value === this.value());
  }

  get displayLabel(): string {
    return this.selectedOption ? this.selectedOption.label : (this.placeholder() || 'Seleccionar...');
  }

  toggleOpen(): void {
    if (!this.disabled()) {
      const nextState = !this.isOpen();
      this.isOpen.set(nextState);
      if (!nextState) {
        this.searchQuery.set('');
      }
    }
  }

  clearSearch(event: MouseEvent): void {
    event.stopPropagation();
    this.searchQuery.set('');
    this.searchInputRef()?.nativeElement.focus();
  }

  closeDropdown(): void {
    this.isOpen.set(false);
    this.searchQuery.set('');
  }

  handleSelect(val: string): void {
    if (this.disabled()) return;
    this.value.set(val);
    this.isOpen.set(false);
    this.searchQuery.set('');
  }

  // Cerrar el dropdown al hacer click afuera
  @HostListener('document:mousedown', ['$event'])
  handleClickOutside(event: MouseEvent): void {
    if (!this.elRef.nativeElement.contains(event.target)) {
      if (this.isOpen()) {
        this.isOpen.set(false);
        this.searchQuery.set('');
      }
    }
  }
}
