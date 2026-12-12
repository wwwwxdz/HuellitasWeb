# Directiva `appScrollReveal` — Animaciones al hacer scroll

Directiva Angular standalone que añade animaciones suaves cuando los elementos entran en el viewport durante el scroll.

---

## Uso Básico

Importa la directiva en tu componente:

```typescript
import { ScrollRevealDirective } from '../../shared/directives/scroll-reveal.directive';

@Component({
  // ...
  imports: [ScrollRevealDirective],
})
```

Aplícala a cualquier elemento en tu template:

```html
<section appScrollReveal>
  <!-- Tu contenido -->
</section>
```

---

## Opciones

### `[delay]` — Retraso en milisegundos

Útil para crear efectos "stagger" (animaciones escalonadas):

```html
<div appScrollReveal>Primera sección</div>
<div appScrollReveal [delay]="100">Segunda sección (100ms después)</div>
<div appScrollReveal [delay]="200">Tercera sección (200ms después)</div>
```

**Delays predefinidos en CSS:** `100`, `200`, `300`, `400`, `500` ms.

### `[threshold]` — Porcentaje visible para activar

Por defecto es `0.1` (10% del elemento visible):

```html
<!-- Activar cuando el 30% del elemento esté visible -->
<section appScrollReveal [threshold]="0.3">
  <!-- Contenido -->
</section>
```

---

## Personalización

### Cambiar la animación

Los estilos están en `src/styles/_base.scss`:

```scss
.scroll-reveal {
  opacity: 0;
  transform: translateY(40px); // ← Puedes cambiarlo a translateX, scale, etc.
  transition:
    opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1),
    transform 0.8s cubic-bezier(0.16, 1, 0.3, 1);

  &.is-visible {
    opacity: 1;
    transform: translateY(0);
  }
}
```

### Variantes de animación (opcional)

Si quieres diferentes efectos por elemento, puedes crear clases adicionales:

```scss
.scroll-reveal--fade-in {
  transform: none; // Solo fade, sin movimiento
}

.scroll-reveal--slide-left {
  transform: translateX(-40px);
}

.scroll-reveal--scale {
  transform: scale(0.9);
}
```

Y aplicarlas en el HTML:

```html
<div appScrollReveal class="scroll-reveal--fade-in">...</div>
```

---

## Accesibilidad

La directiva respeta `prefers-reduced-motion` automáticamente. Los usuarios que prefieran menos movimiento verán el contenido sin animaciones.

---

## Ejemplo Completo — Home

```html
<main>
  <!-- Sin animación (hero siempre visible) -->
  <app-hero-section></app-hero-section>

  <!-- Con animación básica -->
  <app-features-section appScrollReveal></app-features-section>

  <!-- Con delay (stagger effect) -->
  <app-pets-showcase-section appScrollReveal [delay]="100"></app-pets-showcase-section>
  <app-adoption-section appScrollReveal [delay]="100"></app-adoption-section>

  <!-- Con threshold personalizado -->
  <app-newsletter-section appScrollReveal [threshold]="0.2"></app-newsletter-section>
</main>
```

---

## Notas Técnicas

- **Intersection Observer API:** Moderna, performante y compatible con todos los navegadores actuales.
- **Solo se anima una vez:** Después de entrar en viewport, el elemento deja de ser observado (optimización).
- **SSR Safe:** La directiva solo se ejecuta en el navegador (detecta `window`).
