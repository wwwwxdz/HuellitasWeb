import { Component, computed, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-tags-input',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './tags-input.html',
  styleUrl: './tags-input.scss',
})
export class TagsInputComponent {
  /** Lista de etiquetas seleccionadas (two-way binding con [(tags)]) */
  readonly tags = model<string[]>([]);

  /** Placeholder del campo de texto */
  readonly placeholder = input<string>('Escribe una característica...');

  /** Límite máximo de etiquetas */
  readonly maxTags = input<number>(10);

  readonly query = signal<string>('');
  readonly isFocused = signal<boolean>(false);

  readonly trimmedQuery = computed<string>(() => this.query().replace(/,/g, '').trim());

  readonly isDuplicate = computed<boolean>(() => {
    const val = this.trimmedQuery().toLowerCase();
    if (!val) return false;
    return this.tags().some((t) => t.toLowerCase() === val);
  });

  readonly isLimitReached = computed<boolean>(() => this.tags().length >= this.maxTags());

  readonly showSuggestion = computed<boolean>(
    () => this.isFocused() && this.trimmedQuery().length > 0,
  );

  addCurrentTag(inputEl?: HTMLInputElement): void {
    const val = this.trimmedQuery();
    if (!val || this.isDuplicate() || this.isLimitReached()) return;

    this.tags.update((prev) => [...prev, val]);
    this.query.set('');
    if (inputEl) {
      inputEl.value = '';
      inputEl.focus();
    }
  }

  removeTag(index: number, event: MouseEvent): void {
    event.stopPropagation();
    this.tags.update((prev) => prev.filter((_, i) => i !== index));
  }

  onQueryChange(value: string, inputEl?: HTMLInputElement): void {
    const sanitized = (value ?? '').replace(/,/g, '');
    this.query.set(sanitized);
    if (inputEl && inputEl.value !== sanitized) {
      inputEl.value = sanitized;
    }
  }

  onKeyDown(event: KeyboardEvent, inputEl: HTMLInputElement): void {
    if (event.key === ',') {
      event.preventDefault();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      this.addCurrentTag(inputEl);
    } else if (event.key === 'Backspace' && !this.query() && this.tags().length > 0) {
      this.tags.update((prev) => prev.slice(0, -1));
    }
  }
}
