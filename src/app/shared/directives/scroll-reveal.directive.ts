import { Directive, ElementRef, OnInit, OnDestroy, input } from '@angular/core';

@Directive({
  selector: '[appScrollReveal]',
  standalone: true,
  host: {
    '[class.scroll-reveal]': 'variant() !== "card"',
    '[class.scroll-reveal--card]': 'variant() === "card"',
    '[attr.data-reveal-delay]': 'delay()',
  },
})
export class ScrollRevealDirective implements OnInit, OnDestroy {
  /** Delay opcional en ms (0, 100, 200, 300...) */
  readonly delay = input<number>(0);

  /** Umbral para activar (0 a 1). Default 0.1 = 10% del elemento visible */
  readonly threshold = input<number>(0.1);

  /**
   * Variante visual:
   *  - 'default': sube desde abajo (translateY 40px) + fade
   *  - 'card':    sube poco (20px) + ligero scale + fade. Para elementos
   *               dentro de tracks horizontales donde un translateY grande
   *               rompería el layout.
   */
  readonly variant = input<'default' | 'card'>('default');

  private observer?: IntersectionObserver;

  constructor(private el: ElementRef<HTMLElement>) {}

  ngOnInit(): void {
    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setTimeout(() => {
              this.el.nativeElement.classList.add('is-visible');
            }, this.delay());

            this.observer?.unobserve(entry.target);
          }
        });
      },
      {
        threshold: this.threshold(),
        rootMargin: '0px 0px -50px 0px',
      }
    );

    this.observer.observe(this.el.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
