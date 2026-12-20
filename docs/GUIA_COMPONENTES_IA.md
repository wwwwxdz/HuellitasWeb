# Guía de Componentes Reutilizables para la IA — Huellitas al Rescate (`HW`)

> **Regla de oro para la IA:** Antes de crear HTML/SCSS manual para botones, inputs, modales, selects, badges, tabs, tarjetas o retroceso, **revisa esta guía y reutiliza el componente existente** en `src/app/shared/components/`. Todos son **Standalone Components** con Angular Signals (`input`, `model`, `output`).

---

## 1. Controles y Formularios

### `app-button` — Botón principal del sistema
* **Archivo:** `src/app/shared/components/button/button.ts` (`ButtonComponent`)
* **Inputs:**
  * `variant`: `'primary' | 'secondary' | 'outline' | 'subtle'` (default `'primary'`)
  * `size`: `'sm' | 'md' | 'lg'` (default `'md'`)
  * `shape`: `'pill' | 'rounded'` (default `'pill'`)
  * `type`: `'button' | 'submit' | 'reset'` (default `'button'`)
  * `fullWidth`, `disabled`, `selected`, `loading`: `boolean`
  * `icon`: `string` (Material Icons) | `iconPosition`: `'left' | 'right'`
* **Outputs:** `btnClick: MouseEvent`
* **Uso:**
  ```html
  <app-button variant="primary" size="lg" shape="pill" (btnClick)="onSave()">
    Guardar
  </app-button>
  ```

### `app-back-button` — Botón circular de retroceso
* **Archivo:** `src/app/shared/components/back-button/back-button.ts` (`BackButtonComponent`)
* **Inputs:**
  * `ariaLabel`: `string` (default `'Volver'`)
  * `icon`: `string` (default `'chevron_left'`)
  * `variant`: `'translucent' | 'neutral'` (default `'translucent'`, `rgba(0,0,0,0.4)` con icono blanco; `'neutral'` usa `$NeutralBackground4-Rest`)
  * `size`: `'sm' | 'md' | 'lg'` (`2.8rem`, `3.2rem`, `4rem`; default `'md'`)
  * `disabled`: `boolean`
* **Outputs:** `backClick: MouseEvent`
* **Uso:** Ideal para cards de Auth (esquina superior izquierda), pasos de formularios o cabeceras compactas.
  ```html
  <app-back-button ariaLabel="Volver al paso anterior" (backClick)="onBack()" />
  ```

### `app-input` — Campo de texto
* **Archivo:** `src/app/shared/components/input/input.ts` (`InputComponent`)
* **Models / Inputs:**
  * `value = model<string>('')` (enlazar con `[(value)]`)
  * `variant`: `'default' | 'neutral'` (`'neutral'` usa `$NeutralBackground2-Rest` + borde `$NeutralStroke2-Rest`)
  * `shape`: `'rounded' | 'pill'` (default `'rounded'`)
  * `type`, `placeholder`, `ariaLabel`, `disabled`, `required`
* **Uso:**
  ```html
  <app-input variant="neutral" shape="pill" placeholder="Tu correo" [(value)]="email" />
  ```

### `app-select` — Selector desplegable (con buscador opcional)
* **Archivo:** `src/app/shared/components/select/select.ts` (`Select`, interfaz `SelectOption`)
* **Models / Inputs:** `options: SelectOption[]`, `value = model<string>('')`, `placeholder`, `disabled`, `id`, `searchable: boolean`, `searchPlaceholder`.

### `app-checkbox` — Casilla de verificación
* **Archivo:** `src/app/shared/components/checkbox/checkbox.ts` (`CheckboxComponent`)
* **Models / Inputs:** `value = model<boolean>(false)`, `disabled: boolean`.

### `app-label` — Etiqueta de campo
* **Archivo:** `src/app/shared/components/label/label.ts` (`LabelComponent`)
* **Inputs:** `forId: string`, `required: boolean`.

### `app-code-input` — Entrada de código OTP (6 dígitos)
* **Archivo:** `src/app/shared/components/code-input/code-input.ts` (`CodeInputComponent`)
* **Models:** `codeValue = model<string>('')` (usado en verificación de registro y recuperación de contraseña).

### `app-date-picker` y `app-time-picker` — Selectores de fecha y hora
* **`date-picker`:** `src/app/shared/components/date-picker/date-picker.ts` (`DatePicker`) — `mode: 'range' | 'single'`, `range`, `value = model<Date | null>(null)`, `rangeChange`, `dateChange`.
* **`time-picker`:** `src/app/shared/components/time-picker/time-picker.ts` (`TimePickerComponent`) — implementa `ControlValueAccessor` (compatible con `ngModel` / Reactive Forms).

---

## 2. Modales, Overlays y Feedback

### `app-modal` — Modal genérico reutilizable
* **Archivo:** `src/app/shared/components/modal/modal.ts` (`ModalComponent`)
* **Models / Inputs:**
  * `isOpen = model<boolean>(false)` (bloquea scroll del `body` automáticamente)
  * `title: string`
  * `size`: `'sm' | 'md' | 'lg'` (default `'md'`)
  * `showFooter: boolean` (default `true`)
  * `allowOverflow: boolean` (útil cuando contiene dropdowns/selects)
* **Outputs:** `closed: void`
* **Uso:**
  ```html
  <app-modal [(isOpen)]="showModal" title="Crear colección" size="sm" [showFooter]="false">
    <!-- contenido proyectado -->
  </app-modal>
  ```

### Otros Modales y Overlays especializados
| Selector | Archivo | Uso |
| :--- | :--- | :--- |
| `app-auth-modal` | `shared/components/auth-modal/` | Solicita inicio de sesión a usuarios anónimos. |
| `app-flag-modal` | `shared/components/flag-modal/` | Modal de denuncias (`isOpen`, `target`, `isFlagging`, `[(motivo)]`, `[(descripcion)]`, `closed`, `confirmSubmit`). |
| `app-image-viewer` | `shared/components/image-viewer/` | Lightbox a pantalla completa (`[src]`, `(close)`). |
| `app-image-carousel` | `shared/components/image-carousel/` | Galería deslizable de fotos (`[images]`, `[zoomable]`, `(imageClick)`). |
| `app-options-dropdown` | `shared/components/options-dropdown/` | Menú contextual de 3 puntos (`[options]`, `[triggerIcon]`, `(optionSelected)`). |
| `app-mention-overlay` | `shared/components/mention-overlay/` | Autocompletado de menciones `@usuario` (`(mentionSelected)`). |
| `app-toast-container` | `shared/components/toast-container/` | Contenedor global de toasts (se controla vía `ToastService`). |

---

## 3. Tarjetas, Carruseles, Badges y Filtros de Mascotas

### `app-pet-card` — Tarjeta ligera de mascota (Home / Carruseles)
* **Archivo:** `src/app/shared/components/pet-card/pet-card.ts` (`PetCardComponent`)
* **Inputs:** `pet = input.required<PetCardModel>()` (formato ligero `view=card`), `isSaved: boolean`.
* **Outputs:** `save: PetCardModel`, `share: PetCardModel`.
* **Características:** Muestra `app-pet-card-badge` superior, galería de hasta 6 fotos con dots, badge `tint` de `condicion_encontrado` (si `estado === 1`), cinta de recompensa, botón `Compartir` (`app-button[variant="secondary"]`) y botón guardar (`bookMakerIcon.svg` / `bookMakerSolidICon.svg`).

### `app-pet-card-badge` — Badge de estado / categoría
* **Archivo:** `src/app/shared/components/pet-card-badge/pet-card-badge.ts` (`PetCardBadgeComponent`)
* **Inputs:**
  * `status`: `'perdido' | 'encontrado' | 'adopcion' | 'blog' | number | null`
  * `color`: `'brand' | 'danger' | 'warning' | 'blue' | 'gray' | null` (prioritario sobre `status`)
  * `variant`: `'filled' | 'tint'` (`'filled'` sólido pegado al borde superior; `'tint'` fondo `$NeutralBackground4-Rest` con `border-radius: 0.6rem`)
  * `customLabel`: `string | null`
* **Uso:**
  ```html
  <app-pet-card-badge [status]="pet.estado" />
  <app-pet-card-badge variant="tint" color="blue" customLabel="Deambulando" />
  ```

### `app-pets-carousel` — Carrusel horizontal de mascotas con filtros
* **Archivo:** `src/app/shared/components/pets-carousel/pets-carousel.ts` (`PetsCarouselComponent`)
* **Inputs:** `pets: PetCardModel[]` (req), `savedIds: Set<string>`, `theme: 'dark' | 'light'`, `showSpeciesFilter: boolean`, `ctaText`, `ctaRoute`.
* **Outputs:** `save`, `share`.
* **Internamente usa:** `app-pet-species-filter`, `app-carousel-arrow-btn`, `app-pet-card` y `appDragScroll`.

### `app-pet-species-filter` — Filtros por especie (Todos / Perros / Gatos / Otros)
* **Archivo:** `src/app/shared/components/pet-species-filter/pet-species-filter.ts` (`PetSpeciesFilterComponent`)
* **Inputs:** `activeFilter: 'todos' | 'perro' | 'gato' | 'otro'`, `variant: 'filled' | 'filled-light'`.
* **Outputs:** `filterChange`.

### Otras tarjetas y elementos de dominio
| Selector | Archivo | Uso |
| :--- | :--- | :--- |
| `app-mini-pet-card` | `shared/components/mini-pet-card/` | Tarjeta compacta (`[pet]: PetCardModel \| PetReport`, `(clicked)`). |
| `app-post-card-social` | `shared/components/post-card-social/` | Tarjeta social completa con likes, comentarios, compartir y denuncias (Feed / Perfil). |
| `app-comment-item` | `shared/components/comment-item/` | Comentario anidado con respuestas, likes y menciones. |
| `app-notification-item` | `shared/components/notification-item/` | Ítem de notificación (`[notification]`, `(clicked)`, `(delete)`). |
| `app-avatar` | `shared/components/avatar/` | Avatar circular con fallback de iniciales (`[src]`, `[name]`, `[size]`). |
| `app-badge` | `shared/components/badge/` | Badge simple de estado (`[status]` req, `[icon]`). |

---

## 4. Navegación, Layout y Tabs

| Selector | Archivo | Props clave |
| :--- | :--- | :--- |
| `app-topbar` | `shared/components/topbar/` | `hideOnScroll: boolean` (default `true`; usar `false` en páginas estáticas como Auth). |
| `app-navbar` | `shared/components/navbar/` | Barra principal responsive (desktop / tablet / mobile con `hamburguesaIcon.svg`, notificaciones, chats y `app-profile-dropdown`). |
| `app-footer` | `shared/components/footer/` | Footer global oscuro (`$brand-20`) con branding, redes, columnas y barra legal. |
| `app-profile-dropdown` | `shared/components/profile-dropdown/` | Menú de perfil del usuario autenticado (Perfil, Ajustes, cambio de tema, Cerrar sesión). |
| `app-tabs` | `shared/components/tabs/` | Tabs genéricos (`tabs`/`options`, `[(value)]`, `variant: 'default' \| 'primary' \| 'full-width'`, `(tabChange)`). |
| `app-showcase-tabs` | `shared/components/showcase-tabs/` | Pestañas tipo carpeta del Home (`[tabs]`, `[activeTab]`, `(tabChange)`). |
| `app-carousel-arrow-btn` | `shared/components/carousel-arrow-btn/` | Botón circular de flecha para carruseles (`direction: 'prev' \| 'next'`, `ariaLabel`, `disabled`, `(clicked)`). |
| `app-separator` | `shared/components/separator/` | Separador horizontal (`margin`, `color`). |

---

## 5. Directivas y Pipes Reutilizables (`src/app/shared/`)

### Directivas (`shared/directives/`)
* **`appDragScroll`** (`drag-scroll.directive.ts`): Convierte cualquier contenedor con `overflow-x: auto` en arrastrable con mouse/touch sin interferir con clics en botones internos.
* **`appScrollReveal`** (`scroll-reveal.directive.ts`): Anima la entrada de secciones al entrar al viewport (`[delay]`). Ver [`SCROLL_REVEAL_DIRECTIVA.md`](./SCROLL_REVEAL_DIRECTIVA.md).
* **`mention-input.directive.ts`**: Habilita autocompletado de `@usuario` en inputs/textareas.

### Pipes (`shared/pipes/`)
* **`timeAgo`** (`time-ago.pipe.ts`): Formatea fechas ISO a texto relativo ("Hace 5 min", "Ayer").
* **`mentionHighlight`** (`mention-highlight.pipe.ts`): Resalta `@menciones` en comentarios y textos.
* **`selectOptions`** (`select-options.pipe.ts`): Adapta arrays genéricos a `SelectOption[]` para `app-select`.
