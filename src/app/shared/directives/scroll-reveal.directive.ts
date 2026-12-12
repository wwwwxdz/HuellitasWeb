import { Directive, ElementRef, OnInit, OnDestroy, input } from '@angular/core';

@Directive({
  selector: '[appScrollReveal]',
  standalone: true,
  host: {
    '[class.scroll-reveal]': 'true',
    '[attr.data-reveal-delay]': 'delay()',
  },
})
export class ScrollRevealDirective implements OnInit, OnDestroy {
  /** Delay opcional en ms (0, 100, 200, 300...) */
  readonly delay = input<number>(0);

  /** Umbral para activar (0 a 1). Default 0.1 = 10% del elemento visible */
  readonly threshold = input<number>(0.1);

  private observer?: IntersectionObserver;

  constructor(private el: ElementRef<HTMLElement>) {}

  ngOnInit(): void {
    // Configurar el observer
    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            // Cuando el elemento entra en viewport
            setTimeout(() => {
              this.el.nativeElement.classList.add('is-visible');
            }, this.delay());

            // Opcional: dejar de observar después de revelar (animación solo una vez)
            this.observer?.unobserve(entry.target);
          }
        });
      },
      {
        threshold: this.threshold(),
        rootMargin: '0px 0px -50px 0px', // Trigger un poco antes de que llegue al borde inferior
      }
    );

    // Empezar a observar el elemento
    this.observer.observe(this.el.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
