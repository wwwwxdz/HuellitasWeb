# Guía de Estilos, Tokens y Convenciones — Huellitas al Rescate

Documento de referencia para el desarrollo de UI en el proyecto Angular 21 (`HW`).

> Para reglas específicas de uso de colores, fondos, títulos, subtítulos, inputs y botones en **Modo Día (Light Mode)** basadas en `home` y `login`, consultar [`GUIA_MODO_DIA_IA.md`](./GUIA_MODO_DIA_IA.md).
> Para el catálogo detallado de componentes, directivas y pipes reutilizables (inputs, outputs y ejemplos), consultar [`GUIA_COMPONENTES_IA.md`](./GUIA_COMPONENTES_IA.md).

---

## 1. Arquitectura de Estilos (`src/styles/`)

Todos los estilos globales se cargan desde [`src/styles.scss`](../src/styles.scss) (configurado en `angular.json`):

| Archivo | Propósito |
| :--- | :--- |
| [`_base.scss`](../src/styles/_base.scss) | Define **`1rem = 10px`** (`html { font-size: 62.5%; }`), `@font-face` locales (`House Easter` y `Cascadia Mono`), reset global y `.site-header` sticky. |
| [`_design-tokens.scss`](../src/styles/_design-tokens.scss) | **CSS Custom Properties** globales en `:root` (tema Light). Se usan en **cualquier `.scss` sin importar nada** vía `var(--NombreToken)`. |
| [`_variables.scss`](../src/styles/_variables.scss) | Paletas base SCSS, aliases de tokens (`$BrandBackground1-Rest`, etc.), tokens y mixins de tipografía (`@include text-title-1(...)`). |
| [`_breakpoints.scss`](../src/styles/_breakpoints.scss) | Puntos de corte y mixins responsivos (`mobile`, `tablet`, `pc-medium`, `pc-large`, `desktop`, `respond-to`). |
| [`_typography.scss`](../src/styles/_typography.scss) | Clases utilitarias globales `.text-*` (`.text-title-1`, `.text-body-1`, etc.). |

> **Regla del proyecto:** **No declarar variables locales** (`$mi-color: ...`) dentro de los `.scss` de componentes o features. Usar siempre los tokens globales.

---

## 2. Escala Base (`1rem = 10px`)

En `_base.scss`:

```scss
html {
  font-size: 62.5%; // 62.5% de 16px = 10px
}
```

Ejemplos de conversión rápida:
* `0.8rem` = `8px`
* `1rem` = `10px`
* `1.23rem` = `12.3px`
* `1.8rem` = `18px`
* `2.4rem` = `24px`
* `5rem` = `50px`
* `136rem` = `1360px`

---

## 3. Cómo usar las Variables Globales

### Opción A — Sin importar nada (CSS Custom Properties)
Disponibles automáticamente en cualquier archivo `.scss`:

```scss
.mi-card {
  background-color: var(--Colors-Neutral-White);
  border: 1px solid var(--BrandStroke2-Rest);
  border-radius: var(--CornerRadius-120);
  box-shadow: 0 4px 12px var(--Shadow-BrandAmbient);
}
```

### Opción B — Como variables SCSS (requiere `@use`)
Necesario cuando usas mixins de tipografía, breakpoints o funciones SCSS (`color.adjust`, etc.):

```scss
@use "styles/variables" as *;
@use "styles/breakpoints" as *;

.mi-card__titulo {
  @include text-title-3($BrandForegroundStatic-Rest);
}
```

---

## 4. Catálogo de Design Tokens (Figma)

### A. Paletas Base
* **Brand 01 (Verde oliva):** `$brand-10` (`#111500`) hasta `$brand-160` (`#f2f7de`).
* **Brand 02 (Amarillo):** `$brand-02-10` (`#151200`) hasta `$brand-02-160` (`#f9f2c8`).
* **Brand 03 (Naranja):** `$brand-03-10` (`#150b00`) hasta `$brand-03-160` (`#ede1d4`).
* **Colors / Neutral:**
  * `--Colors-Neutral-White` (`#ffffff`)
  * `--Colors-Neutral-Grey-2` (`#0b0a03`) hasta `--Colors-Neutral-Grey-98` (`#fffef5`) en pasos pares (`2, 4, 6 ... 98`).
  * Ejemplos frecuentes: `Grey-8` (`#1c1b11`), `Grey-38` (`#6b695d`), `Grey-90` (`#f2f0e1`, también `$gray-90`), `Grey-96` (`#fffdf0`).

### B. Tokens Semánticos (disponibles con `var(--...)` y `$...`)
* **Neutral Foreground:**
  * `NeutralForeground1-Rest` / `Hover` / `Pressed` / `Selected` (`Grey-8`)
  * `NeutralForeground2Brand-Hover` / `Pressed` / `Selected`
  * `NeutralForeground3-Rest` (`Grey-38`, usar vía `var(--NeutralForeground3-Rest)`)
  * `NeutralForeground3Brand-Hover` / `Pressed` / `Selected`
  * `NeutralForegroundDisabled-Rest` (`Grey-62`)
  * `NeutralForegroundOnBrand-Rest` (`White`)
* **Neutral Background:**
  * `NeutralBackground2-Rest` (`Grey-98`), `NeutralBackground4-Rest` (`Grey-94`), `NeutralBackground5-Rest` (`Grey-92`), `NeutralBackground6-Rest` (`Grey-90`)
* **Neutral Stroke:**
  * `NeutralStroke2-Rest` (`Grey-88`), `NeutralStroke3-Rest` (`Grey-64`)
  * `NeutralStrokeAccessible-Selected`
  * `NeutralStrokeOnBrand1-Rest`, `NeutralStrokeOnBrand2-Rest` / `Hover` / `Pressed` / `Selected`
* **Brand Background:**
  * `BrandBackground1-Rest` / `Hover` / `Pressed` / `Selected` (Verde principal)
  * `BrandBackground2-Rest` / `Hover` / `Pressed` (Verde claro)
  * `BrandBackground3-Rest` / `Hover` / `Pressed` / `Selected` (Amarillo)
  * `BrandBackground4-Rest` / `Hover` / `Pressed` / `Selected` (Naranja)
  * `BrandBackgroundInverted-Rest` / `Hover` / `Pressed` / `Selected`
  * `BrandBackgroundCompound-Rest` / `Hover` / `Pressed`
  * `BrandBackgroundStatic1-Rest`, `BrandBackgroundStatic3-Rest`, `BrandBackgroundStatic4-Rest`
* **Brand Foreground:**
  * `BrandForeground1-Rest`, `BrandForeground1-Rest2` (Amarillo), `BrandForeground1-Rest3` (Naranja `#e57700`)
  * `BrandForeground2-Rest` / `Hover` / `Pressed`
  * `BrandForeground3-Rest` / `Hover` / `Pressed`
  * `BrandForegroundStatic-Rest` (`$brand-20` `#1c2300`)
  * `BrandForegroundLink-Rest` / `Hover` / `Pressed` / `Selected`
  * `BrandForegroundInverted-Rest` / `Hover` / `Pressed`
  * `BrandForegroundOnLight-Rest` / `Hover` / `Pressed` / `Selected`
  * `BrandForegroundCompound-Rest` / `Hover` / `Pressed`
* **Brand Stroke:**
  * `BrandStroke1-Rest`, `BrandStroke2-Rest` / `Hover` / `Pressed`, `BrandStroke2Contrast-Rest`, `BrandStrokeCompound-Rest` / `Hover` / `Pressed`
* **Shadows:**
  * `Shadow-BrandAmbient` (`rgba(0, 0, 0, 0.25)`)
  * `Shadow-BrandKey` (`rgba(0, 0, 0, 0.3)`)

### C. Border Radius y Corner Radius
* **Escala base (`CornerRadius`):**
  * `--CornerRadius-None` (`0`)
  * `--CornerRadius-20` (`0.2rem` / `2px`)
  * `--CornerRadius-40` (`0.4rem` / `4px`)
  * `--CornerRadius-60` (`0.6rem` / `6px`)
  * `--CornerRadius-80` (`0.8rem` / `8px`)
  * `--CornerRadius-120` (`1.2rem` / `12px`)
  * `--CornerRadius-160` (`1.6rem` / `16px`)
  * `--CornerRadius-240` (`2.4rem` / `24px`)
  * `--CornerRadius-320` (`3.2rem` / `32px`)
  * `--CornerRadius-400` (`4rem` / `40px`)
  * `--CornerRadius-Circular` (`9999px`)
* **Layout semántico (`BorderRadius`):**
  * `--BorderRadius-None` (`None`)
  * `--BorderRadius-Small` (`20`)
  * `--BorderRadius-Medium` (`40`)
  * `--BorderRadius-Large` (`60`)
  * `--BorderRadius-XLarge` (`80`)
  * `--BorderRadius-Circular` (`Circular`)

---

## 5. Tipografía y Mixins

Fuentes activas en el proyecto:
* **Heading (`$font-house`):** `"House Easter", cursive` (local en `public/fonts/House Easter.ttf`)
* **Subheading (`$font-brand`):** `"Outfit", sans-serif` (Google Fonts)
* **Base / Body (`$font-main` / `$font-body`):** `"Be Vietnam Pro", sans-serif` (Google Fonts)
* **Mono (`$font-mono`):** `"Cascadia Mono", monospace` (local en `public/fonts/mono/`)
* **Iconos:** `"Material Icons"` (Google Fonts) + SVGs propios en `public/icons/`

Mixins disponibles (pasando color opcional como parámetro):

```scss
@use "styles/variables" as *;

.titulo {
  @include text-title-1($BrandBackgroundStatic4-Rest);
}
.nombre-mascota {
  @include text-title-3($BrandForegroundStatic-Rest);
}
.fecha {
  @include text-caption-1($NeutralForeground3-Rest);
}
.ubicacion {
  @include text-caption-1-strong($NeutralForeground3-Rest);
}
```

Lista completa de mixins: `text-display`, `text-large-title`, `text-title-1`, `text-title-2`, `text-title-3`, `text-subtitle-1`, `text-subtitle-2`, `text-body-1`, `text-body-1-strong`, `text-body-1-stronger`, `text-body-2`, `text-body-2-strong`, `text-caption-1`, `text-caption-1-strong`, `text-caption-1-stronger`, `text-caption-2`, `text-caption-2-strong`, o `@include text-style('nombre', $color)`.

---

## 6. Breakpoints (`_breakpoints.scss`)

| Variable | Ancho | Mixin | Regla CSS |
| :--- | :--- | :--- | :--- |
| `$bp-mobile` | `393px` | `@include mobile` | `@media (max-width: 393px)` |
| `$bp-tablet` | `900px` | `@include tablet` | `@media (max-width: 900px)` |
| `$bp-pc-medium` | `1600px` | `@include pc-medium` | `@media (max-width: 1600px)` |
| `$bp-pc-large` | `1980px` | `@include pc-large` | `@media (max-width: 1980px)` |
| — | `>= 901px` | `@include desktop` | `@media (min-width: 901px)` |

También puedes usar `@include respond-to(mobile | tablet | pc-medium | pc-large)`.

---

## 7. Convención BEM (Block, Element, Modifier)

Todo nuevo componente o sección debe estructurarse en **BEM**:

* **Bloque (`.bloque`):** Componente o sección independiente (ej. `.pet-card`, `.hero`, `.features-section`, `.pets-showcase`).
* **Elemento (`.bloque__elemento`):** Parte interna del bloque separada por doble guion bajo `__` (ej. `.pet-card__media`, `.pet-card__title`, `.hero__actions`).
* **Modificador (`.bloque--estado` / `.bloque__elemento--estado`):** Variante o estado separado por doble guion `--` (ej. `.pets-showcase__tab--active`, `.hero__btn--report`, `.pet-card__dot--active`).

Ejemplo práctico en SCSS con anidación BEM:

```html
<section class="features-section">
  <header class="features-section__header">
    <h2 class="features-section__title">Título</h2>
  </header>
  <article class="feature-card">
    <div class="feature-card__badge">1</div>
    <h3 class="feature-card__title">Paso</h3>
  </article>
</section>
```

```scss
@use "styles/variables" as *;
@use "styles/breakpoints" as *;

.features-section {
  background-color: $gray-90;

  &__header {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  &__title {
    @include text-title-1($BrandBackgroundStatic4-Rest);
  }
}

.feature-card {
  border-radius: var(--CornerRadius-240);

  &__badge {
    background-color: var(--BrandBackground1-Rest);
    color: var(--NeutralForegroundOnBrand-Rest);
  }

  &__title {
    color: var(--BrandForeground1-Rest2);
  }
}
```

---

## 8. Convenciones de Angular y Verificación

1. **Standalone Components & Signals:** Usar `input()`, `output()`, `signal()`, `computed()` y `viewChild()` junto al nuevo control flow (`@if`, `@for`).
2. **Iconos SVG con color dinámico:** Cuando un SVG externo necesite tomar un token de color (`$NeutralForeground3-Rest`, etc.), usar máscara CSS (`mask: url(...) no-repeat center / contain; background-color: ...;`) en lugar de duplicar archivos SVG por color.
3. **Limpieza:** Eliminar código, estilos, imports o assets que queden sin uso tras cada refactor.
4. **Build de verificación:** Antes de cerrar cambios de UI o estilos, validar con:
   ```bash
   npx ng build --configuration=development
   ```
