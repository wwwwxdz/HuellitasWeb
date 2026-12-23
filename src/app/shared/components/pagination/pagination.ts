import { Component, input, output, computed } from '@angular/core';
import { ButtonComponent } from '../button/button';

export type PaginationToken = number | 'ellipsis';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [ButtonComponent],
  templateUrl: './pagination.html',
  styleUrl: './pagination.scss',
})
export class PaginationComponent {
  /** Página actual (base 1) */
  readonly currentPage = input.required<number>();

  /** Total de elementos reportados por el backend */
  readonly totalItems = input.required<number>();

  /** Elementos por página */
  readonly pageSize = input<number>(12);

  /** Respaldo cuando el backend indica hasMore aunque total sea parcial */
  readonly hasMore = input<boolean>(false);

  /** Deshabilita los controles durante una carga */
  readonly disabled = input<boolean>(false);

  /** Emite la nueva página seleccionada */
  readonly pageChange = output<number>();

  /** Total de páginas calculadas */
  readonly totalPages = computed<number>(() => {
    const size = Math.max(1, this.pageSize());
    const fromTotal = Math.ceil(Math.max(0, this.totalItems()) / size);
    const minPages = this.hasMore() ? this.currentPage() + 1 : this.currentPage();
    return Math.max(1, fromTotal, minPages);
  });

  readonly canGoPrev = computed<boolean>(() => !this.disabled() && this.currentPage() > 1);
  readonly canGoNext = computed<boolean>(
    () => !this.disabled() && (this.currentPage() < this.totalPages() || this.hasMore()),
  );

  /** Rango visible "Mostrando X–Y de Z" */
  readonly rangeLabel = computed<string>(() => {
    const total = this.totalItems();
    if (total <= 0) return '';
    const start = (this.currentPage() - 1) * this.pageSize() + 1;
    const end = Math.min(this.currentPage() * this.pageSize(), total);
    if (start > total) return `Página ${this.currentPage()} de ${this.totalPages()}`;
    return `Mostrando ${start}–${end} de ${total}`;
  });

  /** Lista compacta de páginas con elipsis (ej: 1 ... 4 5 6 ... 12) */
  readonly pageTokens = computed<PaginationToken[]>(() => {
    const total = this.totalPages();
    const current = this.currentPage();

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const tokens: PaginationToken[] = [1];

    if (current > 3) {
      tokens.push('ellipsis');
    }

    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let p = start; p <= end; p++) {
      tokens.push(p);
    }

    if (current < total - 2) {
      tokens.push('ellipsis');
    }

    tokens.push(total);
    return tokens;
  });

  goToPage(page: number): void {
    if (this.disabled()) return;
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    this.pageChange.emit(page);
  }

  prev(): void {
    if (this.canGoPrev()) {
      this.pageChange.emit(this.currentPage() - 1);
    }
  }

  next(): void {
    if (this.canGoNext()) {
      this.pageChange.emit(this.currentPage() + 1);
    }
  }
}
