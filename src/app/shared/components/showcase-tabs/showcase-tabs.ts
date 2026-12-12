import { Component, input, output } from '@angular/core';

export interface ShowcaseTabItem {
  id: string;
  label: string;
  iconSrc?: string;
  iconVariant?: 'exclamation' | 'heart';
}

@Component({
  selector: 'app-showcase-tabs',
  standalone: true,
  imports: [],
  templateUrl: './showcase-tabs.html',
  styleUrl: './showcase-tabs.scss',
})
export class ShowcaseTabsComponent {
  /** Lista de pestañas a renderizar */
  readonly tabs = input.required<ShowcaseTabItem[]>();

  /** ID de la pestaña activa */
  readonly activeTab = input.required<string>();

  /** Emite el ID de la pestaña seleccionada */
  readonly tabChange = output<string>();

  selectTab(id: string): void {
    if (this.activeTab() === id) return;
    this.tabChange.emit(id);
  }
}
