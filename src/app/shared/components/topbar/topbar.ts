import { Component, HostListener, HostBinding, input } from '@angular/core';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [],
  templateUrl: './topbar.html',
  styleUrl: './topbar.scss'
})
export class TopbarComponent {
  /** Si es false, el topbar no se oculta al hacer scroll (útil con .site-header--static) */
  readonly hideOnScroll = input<boolean>(true);

  /** Angular vincula directamente la clase al host element del componente */
  @HostBinding('class.is-hidden') isHidden = false;

  @HostListener('window:scroll', [])
  onScroll(): void {
    if (!this.hideOnScroll()) {
      this.isHidden = false;
      return;
    }
    this.isHidden = window.scrollY > 5;
  }
}
