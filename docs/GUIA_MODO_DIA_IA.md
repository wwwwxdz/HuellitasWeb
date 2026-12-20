# Guía de Modo Día (Light Mode) para la IA — Huellitas al Rescate (`HW`)

> **Propósito:** Referencia prescriptiva para que la IA construya nuevas páginas, formularios y componentes respetando al 100% la identidad visual del **Modo Día** de Huellitas al Rescate, basada en las páginas de referencia **`home`** y **`login`** (`auth-shell`, `_auth-form`, `login-form`).

---

## 1. Filosofía Visual del Modo Día

El Modo Día de Huellitas **no usa grises fríos ni blancos clínicos**. Su identidad es **cálida, orgánica y natural**:
* **Base crema cálida:** `Grey-90` (`#f2f0e1`), `Grey-96` (`#fffdf0`) y `White` (`#ffffff`).
* **Identidad principal (Verde Oliva - Brand 01):** para títulos sobre claro, acciones secundarias y bloques de contraste oscuro (`$brand-20` `#1c2300`, `$brand-30` `#252e00`, `$brand-40` `#313d00`, `$brand-50` `#455700`, `$brand-60` `#576812`).
* **Acento CTA (Naranja - Brand 03):** `$brand-03-90` (`#e57700`) para botones principales, checkboxes activos y enlaces de acción en formularios.
* **Acento sobre oscuro (Amarillo - Brand 02):** `$brand-02-100` (`#ffdd00`) para títulos destacados sobre fondos oscuros o fotografías.
* **Escala base:** `1rem = 10px` (`html { font-size: 62.5%; }`).
* **Tema por defecto:** `ThemeService` inicia en `'light'` (tokens en `:root` dentro de `src/styles/_design-tokens.scss`).

---

## 2. Jerarquía de Fondos (`Backgrounds`)

Usa siempre el token según la profundidad de la capa para mantener contraste y compatibilidad automática con Dark Mode:

| Capa / Uso | Token recomendado | Valor en Modo Día | Dónde se usa (Referencia) |
| :--- | :--- | :--- | :--- |
| **Lienzo base de página** | `var(--NeutralBackground3-Rest)` o `$gray-90` | `#f2f0e1` (`Grey-90`) | `.main-content` (Home), `.navbar`, secciones `features`, `adoption`, `blog`, `collections`. |
| **Card crema elevada / Contenedor de formulario** | `var(--NeutralBackground2-Rest)` | `#fffdf0` (`Grey-96`) | `.auth-card` (Login/Register/Recover), inputs de relleno claro. |
| **Card blanca pura** | `var(--NeutralBackground1-Rest)` o `var(--Colors-Neutral-White)` | `#ffffff` (`White`) | `.pet-card`, `.blog-card`, `.saved-card`, sidebar de perfil/colecciones. |
| **Superficie secundaria / Botones sociales / Chips** | `var(--NeutralBackground4-Rest)` o `var(--NeutralBackground6-Rest)` | `#f2f0e1` (`Grey-90`) | Botones Google/Facebook en Login, fondo de badges `tint`, botones de icono. |
| **Hover / Estado seleccionado sutil** | `var(--NeutralBackground5-Rest)` | `#dddbcc` (`Grey-82`) | `.btn-subtle` (hover, active, selected), ítem activo en sidebars. |
| **Bloques oscuros de contraste (dentro de Light Mode)** | `$brand-30` / `$brand-20` | `#252e00` / `#1c2300` | Topbar y carrusel dark (`$brand-30`); Footer, wrapper newsletter y fondo base de `.auth-page` (`$brand-20`). |
| **Overlays sobre fotografías** | `rgba(17, 21, 0, ...)` o `rgba(18, 21, 0, ...)` | Verde-negro cálido | Hero, Newsletter, Help Huellitas (evitar negro puro frío si se busca calidez). |

---

## 3. Jerarquía de Tipografía y Colores (`Titles`, `Subtitles`, `Body`, `Links`)

Importar siempre `@use "styles/variables" as *;` para usar los mixins tipográficos (`text-*`).

### A. Textos sobre Fondo Claro (Crema `#f2f0e1` / `#fffdf0` o Blanco `#ffffff`)

| Elemento | Mixin + Token de color | Fuente / Valor | Referencia |
| :--- | :--- | :--- | :--- |
| **Título de sección (Home)** | `@include text-title-1($brand-40)` o `$BrandBackgroundStatic4-Rest` | `House Easter` / `#313d00` | `features`, `adoption`, `blog`, `pets-showcase`. |
| **Título de formulario / modal (Login)** | `@include text-title-2(var(--BrandForeground3-Rest))` | `House Easter` / `#455700` | `.auth-card__title` (`¡Bienvenido de vuelta!`). |
| **Título de tarjeta (Card)** | `@include text-title-3($BrandForegroundStatic-Rest)` o `@include text-subtitle-2($BrandForegroundStatic-Rest)` | `Outfit` / `Be Vietnam Pro` / `#1c2300` | `.pet-card__name`, `.blog-card__title`. |
| **Subtítulo de sección (Home)** | `@include text-body-1($NeutralForeground1-Rest)` o `@include text-body-2($NeutralForeground1-Rest)` | `Be Vietnam Pro` / `#1c1b11` | Subtítulos de `features`, `adoption`, `blog`. |
| **Subtítulo de formulario (Login)** | `@include text-body-1($NeutralForeground2-Rest)` | `Be Vietnam Pro` / `#474539` | `.auth-card__subtitle`. |
| **Labels de campos y acciones de texto** | `@include text-caption-1-strong($NeutralForeground1-Rest)` / `@include text-body-1-strong($NeutralForeground1-Rest)` | `Be Vietnam Pro` / `#1c1b11` | `.auth-card__label`, `.blog-card__link`, links del navbar. |
| **Metadatos, fechas, placeholders, divisores** | `@include text-caption-1(var(--NeutralForeground3-Rest))` | `Be Vietnam Pro` / `#6b695d` | `.blog-card__meta-item`, `.auth-card__divider-text`, placeholders e iconos de input. |
| **Texto deshabilitado** | `var(--NeutralForegroundDisabled-Rest)` | `#aaa89a` (`Grey-62`) | Botones `subtle` deshabilitados. |
| **Enlaces de acción destacados (Auth)** | `@include text-caption-1-strong($BrandForeground1-Rest3)` | `#e57700` (Naranja) | "Olvidé mi contraseña", "Regístrate", "Volver". |
| **Enlaces en verde marca** | `var(--BrandForegroundLink-Rest)` (hover `var(--BrandForegroundLink-Hover)`) | `#6d8217` → `#576812` | Enlaces estándar sobre claro. |

> **Regla crítica de SCSS:** Para `NeutralForeground3-Rest` usa siempre `var(--NeutralForeground3-Rest)` (no `$NeutralForeground3-Rest`), ya que no está declarado como variable SCSS en `_variables.scss`.

### B. Textos sobre Fondo Oscuro o Fotografía (Hero, Mapa, Next Steps, Newsletter, Footer)

| Elemento | Mixin + Token de color | Valor | Referencia |
| :--- | :--- | :--- | :--- |
| **Título principal / Banner** | `@include text-large-title($brand-02-100)` o `@include text-title-1($brand-02-100)` | `#ffdd00` (Amarillo) | Hero, Alerts Map, Newsletter. |
| **Título blanco sobre card oscura** | `@include text-title-2(var(--NeutralForegroundOnBrand-Rest))` | `#ffffff` | Next Steps cards. |
| **Subtítulo / Cuerpo sobre oscuro** | `@include text-body-1(var(--NeutralForegroundOnBrand-Rest))` o `text-body-2(...)` | `#ffffff` | Hero, Newsletter, Next Steps, Footer tagline. |
| **Enlaces secundarios en Footer** | `@include text-body-1(var(--Colors-Neutral-Grey-90))` (hover `$brand-100`) | `#f2f0e1` → `#a2b654` | Columnas del Footer. |

---

## 4. Patrones de Componentes UI en Modo Día

### A. Botones (`app-button` y botones de formulario)
Existen **4 variantes oficiales** en `app-button`: `primary`, `secondary`, `outline`, `subtle`.
* **CTA Principal (Naranja — `primary`):**
  * Fondo: `var(--BrandBackground4-Rest)` (`#e57700`) → Hover: `var(--BrandBackground4-Hover)` (`#c26400`) → Pressed: `var(--BrandBackground4-Pressed)`.
  * Texto: `var(--NeutralForegroundOnBrand-Rest)` (`#ffffff`).
  * Forma: `shape="pill"` (`border-radius: var(--BorderRadius-Circular)`). En formularios Auth: `height: 4.4rem; width: 100%;` con sombra en hover `0 6px 16px rgba(229, 119, 0, 0.28)`.
* **Acción Secundaria / Card (`secondary` / verde oliva):**
  * Fondo: `$BrandBackground1-Rest` (`#576812`) → Hover: `$BrandBackground1-Hover` (`#6d8217`).
  * Texto: `var(--NeutralForegroundOnBrand-Rest)`.
* **Botón Social / Neutro (Login):**
  * Fondo: `var(--NeutralBackground6-Rest)` (`#f2f0e1`) → Hover: `var(--NeutralStroke2-Rest)` (`#d3d1c3`).
  * Texto: `$NeutralForeground1-Rest`, `height: 4.4rem`, pill.
* **Outline (`outline`):**
  * Fondo `transparent`, borde `1px solid var(--NeutralStroke3-Rest)` (`#afad9f`), texto `$NeutralForeground1-Rest`.
  * Sobre foto oscura (Hero): borde `1.5px solid rgba(255, 255, 255, 0.45)`, fondo `rgba(0, 0, 0, 0.15)` con `backdrop-filter: blur(4px)`, texto blanco.
* **Subtle (`subtle`):**
  * Reposo: `transparent` sin borde, texto `$NeutralForeground1-Rest`.
  * Hover / Active: `$NeutralBackground5-Rest`.
  * Selected (`.btn--selected`): `$NeutralBackground5-Rest` + `border: 1px solid $NeutralStroke3-Rest`.
  * Disabled: `transparent`, texto `$NeutralForegroundDisabled-Rest`.

### B. Inputs y Formularios (Patrón Login `_auth-form.scss`)
* **Input estándar en card crema:**
  * `height: 4.4rem`, `border-radius: var(--BorderRadius-Circular)` (pill) o `var(--CornerRadius-120)` (`1.2rem`).
  * Fondo reposo: `transparent` (o `var(--NeutralBackground2-Rest)` en `app-input[variant="neutral"]`).
  * Borde reposo: `1px solid var(--NeutralStroke3-Rest)` (`#afad9f`).
  * Texto: `@include text-body-1($NeutralForeground1-Rest)`.
  * Placeholder e iconos internos: `var(--NeutralForeground3-Rest)` (`#6b695d`).
  * **Estado `:focus`:** `border-color: var(--BrandBackground4-Rest); background-color: var(--Colors-Neutral-White); box-shadow: 0 0 0 3px rgba(229, 119, 0, 0.12);`.
* **Checkbox:**
  * Caja `1.8rem × 1.8rem`, `border-radius: var(--CornerRadius-40)`, borde `1.5px solid var(--NeutralStroke3-Rest)`, fondo blanco.
  * Checked: fondo y borde `var(--BrandBackground4-Rest)` con icono blanco.
* **Espaciado vertical en formularios (Login):**
  * Entre secciones de la card (`:host`): `gap: 2rem`.
  * Header (título + subtítulo): `gap: 1.6rem`.
  * Grupo de campos (`__fields`): `gap: 1rem`; label + input (`__field`): `gap: 0.6rem`.
  * Bloque de acciones (botón + link inferior): `gap: 1.2rem`.

### C. Alertas y Estados de Feedback
* **Error:** `background-color: var(--danger-bg)` (`#fdf2f0`), `border: 1px solid var(--danger-border)`, `color: var(--danger-text)` (`#c43501`).
* **Éxito:** `background-color: var(--BrandBackground2-Rest)` (`#f2f7de`), `border: 1px solid var(--BrandStroke2-Rest)`, `color: var(--BrandForeground3-Rest)`.

### D. Badges (`app-pet-card-badge`) y Filtros (`app-pet-species-filter`)
* **Badges `filled` (sobre imágenes):** fondo sólido (`danger: #c43501`, `warning: #e67e00`, `blue: #005b70`, `brand: $brand-20`), texto `#ffffff`, redondeado inferior (`0 0 var(--BorderRadius-Large) var(--BorderRadius-Large)`).
* **Badges `tint` (etiquetas de condición):** fondo `$NeutralBackground4-Rest` (`#f2f0e1`), texto en el color semántico correspondiente, `border-radius: 0.6rem`.
* **Filtros sobre fondo claro (`variant="filled-light"`):** reposo `$NeutralBackground2-Rest` + texto `$BrandForegroundStatic-Rest`; hover `$BrandBackground1-Rest` + blanco; activo `$BrandBackgroundStatic4-Rest` (`#313d00`) + blanco.
* **Filtros sobre fondo oscuro (`variant="filled"`):** reposo `$BrandBackgroundStatic4-Rest` + blanco; hover `$BrandBackground1-Rest`; activo `$NeutralBackground4-Rest` + texto `$NeutralForeground1-Rest`.

---

## 5. Bordes, Radios, Sombras y Decoraciones

* **Divisores y bordes de cards:** `1px solid var(--NeutralStroke2-Rest)` (`#d3d1c3`).
* **Bordes de inputs, botones outline e iconos circulares (navbar):** `1px solid var(--NeutralStroke3-Rest)` (`#afad9f`).
* **Radios estándar:**
  * Secciones y cards grandes: `var(--CornerRadius-240)` (`2.4rem`) o `2.2rem` (`.auth-card`).
  * Cards estándar (blog, features, next-steps, collections): `var(--CornerRadius-160)` (`1.6rem`).
  * Cards compactas, filtros, alertas, inputs rectos: `var(--CornerRadius-120)` (`1.2rem`).
  * Botones CTA, inputs pill, avatares, badges circulares: `var(--BorderRadius-Circular)` (`9999px`).
* **Sombras:**
  * Card clara sobre crema: `0 4px 12px rgba(0, 0, 0, 0.05)` (hover `0 8px 20px rgba(0, 0, 0, 0.08)`).
  * Card flotante sobre fondo oscuro/foto (como `.auth-card`): `0 16px 40px rgba(17, 21, 0, 0.28)`.
* **Decoraciones orgánicas (Home y Auth):** Plantas (`adoptPlantasLeft.png`, `adoptPlantaCenter.png`, `adoptPlantasRight.png`), olas (`wiveTop.png`) y huellitas (`huelltasFull.svg`, `huellasShort.svg`) siempre posicionadas en `absolute` con `pointer-events: none; user-select: none; aria-hidden="true"`.

---

## 6. Checklist Rápido para la IA al Crear o Migrar una Vista

1. **Fondo de página:** Usar `$gray-90` / `var(--NeutralBackground3-Rest)` (nunca `#f5f5f5`, `#f3f4f6` ni `#ffffff` como fondo de pantalla completa).
2. **Cards:** Usar `var(--NeutralBackground1-Rest)` (blanco) para cards de contenido sobre crema, o `var(--NeutralBackground2-Rest)` (crema claro `#fffdf0`) para cards de formulario sobre fondo oscuro/foto.
3. **Títulos:** Usar `@include text-title-1($brand-40)` en cabeceras de sección, `@include text-title-2(var(--BrandForeground3-Rest))` en formularios/modales, y `@include text-title-1($brand-02-100)` sobre fondos oscuros.
4. **Textos:** Principal `$NeutralForeground1-Rest`, subtítulo de formulario `$NeutralForeground2-Rest`, secundario/meta `var(--NeutralForeground3-Rest)`.
5. **CTAs:** Naranja `var(--BrandBackground4-Rest)` en pill para la acción principal; verde `$BrandBackground1-Rest` para acción secundaria; `subtle` para tabs/acciones ligeras.
6. **Sin variables locales ni hex fríos:** Prohibido declarar `$mi-color: ...` en componentes o usar grises azulados (`#0f172a`, `#64748b`, `#e2e8f0`).
7. **BEM + Signals + Control Flow:** Clases en metodología BEM, `signal`/`computed`/`input`/`output` y `@if`/`@for`.
