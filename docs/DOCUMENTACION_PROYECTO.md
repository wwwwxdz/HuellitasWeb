# Documentación Técnica del Proyecto — Huellitas al Rescate (`HW`)

Plataforma web en **Angular 21** para reportar mascotas perdidas/encontradas, visualizar alertas en mapa interactivo, gestionar adopciones y conectar a la comunidad mediante chat y notificaciones en tiempo real.

> Para convenciones de estilos, tokens Figma (`_design-tokens.scss`, `_variables.scss`), breakpoints y metodología **BEM**, consultar [`GUIA_ESTILOS_Y_DESARROLLO.md`](./GUIA_ESTILOS_Y_DESARROLLO.md).

---

## 1. Stack Tecnológico y Dependencias (`package.json`)

| Tecnología / Paquete | Versión | Uso en el proyecto |
| :--- | :--- | :--- |
| **Angular** (`@angular/core`, `common`, `forms`, `router`, `platform-browser`) | `^21.2.0` | Framework principal con Standalone Components, Signals (`signal`, `computed`, `input`, `output`, `viewChild`) y lazy loading por ruta. |
| **Angular CLI / Build** (`@angular/build`, `@angular/cli`) | `^21.2.13` | Compilador `application` (esbuild + Vite dev server). |
| **TypeScript** | `~5.9.2` | Tipado estricto en modelos, servicios y componentes. |
| **RxJS** | `~7.8.0` | Flujos reactivos HTTP/WebSocket y operadores (`take`, `firstValueFrom`, etc.). |
| **Leaflet** (`leaflet` + `@types/leaflet`) | `^1.9.4` / `^1.9.21` | Renderizado de mapas interactivos, marcadores de reportes y filtros geográficos. |
| **Ubigeo Perú** (`ubigeo-peru`) | `^2.0.2` | Catálogo oficial de departamentos, provincias y distritos del Perú (usado en `ajustes` y filtros de ubicación). |
| **Prettier** | `^3.8.1` | Formateo de código. |

### Scripts disponibles (`package.json`)
* `npm start` (`ng serve`): Servidor de desarrollo en caliente (`development`).
* `npm run build` (`ng build`): Build de producción en `dist/hw`.
* `npm run watch` (`ng build --watch --configuration development`): Compilación continua en desarrollo.
* `npx ng build --configuration=development`: Verificación rápida de compilación en desarrollo.

---

## 2. Configuración Principal (`app.config.ts` y `angular.json`)

### `src/app/app.config.ts`
* `provideBrowserGlobalErrorListeners()` — Manejo global de errores del navegador.
* `provideRouter(routes, withComponentInputBinding())` — Enrutamiento con enlace directo de parámetros de ruta a `input()` de componentes.
* `provideHttpClient(withInterceptors([tokenInterceptor]))` — Cliente HTTP con inyección automática de token JWT vía `tokenInterceptor`.

### `angular.json`
* **Estilos globales:** `src/styles.scss` (incluye Leaflet CSS y los parciales de `src/styles/`).
* **Include paths SCSS:** `["src", "src/styles"]` — Permite importar desde cualquier componente con `@use "styles/variables" as *;` y `@use "styles/breakpoints" as *;`.
* **Dependencias CommonJS autorizadas (`allowedCommonJsDependencies`):** `["ubigeo-peru", "leaflet"]` para evitar warnings de optimización en build.
* **Budgets de producción:** Initial `500kB` warning / `1MB` error; estilos por componente `20kB` warning / `40kB` error.
* **Reemplazo de entornos:** En `development`, `src/environments/environment.ts` se reemplaza por `src/environments/environment.development.ts`.

---

## 3. Mapa de Rutas (`src/app/app.routes.ts`)

Todas las vistas principales usan carga diferida (`loadComponent`):

| Ruta | Componente | Guard | Descripción |
| :--- | :--- | :--- | :--- |
| `/` | `HomeComponent` | Público | Landing principal con secciones de hero, pasos, vitrina, mapa, adopciones, próximos pasos y CTA. |
| `/pets/lost` | `LostComponent` | Público | Listado y filtros de mascotas perdidas. |
| `/pets/found` | `FoundComponent` | Público | Listado y filtros de mascotas encontradas. |
| `/pets/reports` | `ReportsComponent` | Público | Explorador general de todos los reportes. |
| `/pets/map` | `MapComponent` | Público | Mapa interactivo completo con puntos geolocalizados (`Leaflet`). |
| `/pets/reports/detail/:id` | `PetDetailComponent` | Público | Ficha detallada de una mascota, galería, ubicación y comentarios. |
| `/pets/report` | `ReportComponent` | `authGuard` | Formulario para crear un nuevo reporte de mascota. |
| `/login` | `AuthComponent` | `publicGuard` | Inicio de sesión y registro. |
| `/register` | *Redirige a `/login`* | — | Alias de registro. |
| `/recover` | `RecoverComponent` | `publicGuard` | Recuperación de contraseña con código de verificación. |
| `/banned` | `BannedComponent` | `onlyBannedGuard` | Pantalla informativa para cuentas suspendidas. |
| `/perfil` y `/perfil/:id` | `PerfilComponent` | `authGuard` | Perfil propio o de otro usuario (reportes creados, likes, compartidos). |
| `/ajustes` | `AjustesComponent` | `authGuard` | Configuración de cuenta, ubicación (`ubigeo-peru`) y contraseña. |
| `/chats` (`/mensajes` redirige aquí) | `ChatCenterComponent` | `authGuard` | Centro de mensajería en tiempo real con vista previa del reporte. |
| `/notifications` | `NotificationsCenterComponent` | `authGuard` | Centro de notificaciones de actividad y alertas. |
| `/dashboard` | *Redirige a `/perfil`* | — | Alias de panel de usuario. |
| `**` | *Redirige a `/`* | — | Fallback para rutas inexistentes. |

---

## 4. Estructura del Proyecto

```text
HW/
├── angular.json
├── package.json
├── docs/
│   ├── DOCUMENTACION_PROYECTO.md
│   └── GUIA_ESTILOS_Y_DESARROLLO.md
├── public/
│   ├── fonts/               # House Easter.ttf y mono/CascadiaMono-{Regular,SemiBold,Bold}.otf
│   ├── icons/               # SVGs propios (machoIcon, hembra, HuellaIcon, saveIcon, locateIcon, etc.)
│   └── images/              # Ilustraciones, fotos de mascotas, patrones y fondos
└── src/
    ├── index.html           # Loader inicial (#app-loader), Google Fonts (Be Vietnam Pro, Outfit, Material Icons)
    ├── styles.scss          # Punto de entrada global + Leaflet CSS
    ├── styles/              # _base.scss, _design-tokens.scss, _variables.scss, _breakpoints.scss, _typography.scss
    ├── environments/        # environment.ts y environment.development.ts
    └── app/
        ├── app.routes.ts
        ├── app.config.ts
        ├── core/            # Auth, guards, interceptores, modelos, servicios y utilidades
        ├── features/        # Módulos de páginas por dominio
        └── shared/          # Componentes UI reutilizables, directivas y pipes
```

---

## 5. Composición del Home (`src/app/features/home/`)

La página principal (`home.html`) sigue este orden vertical:
1. `<div class="site-header">`: `app-topbar` + `app-navbar` (sticky).
2. `<div class="hero-wrapper">` -> `app-hero-section`: Banner principal con fondo `heroSection.png`, CTAs y métricas rápidas.
3. `app-features-section`: "Ayudar es más fácil de lo que imaginas" (4 tarjetas de pasos).
4. `app-pets-showcase-section`: "Reportes recientes: Mascotas que buscan volver a casa" con tabs (*Mascotas perdidas* / *Mascotas encontradas*), cinta `"Comparte y ayuda"` y `<app-pets-carousel theme="dark">`.
5. `<div class="map-wrapper">` -> `app-alerts-map-section`: "Explora nuestro mapa" con vista previa `mapCenter.jpg` y tarjeta Polaroid para reportar.
6. `app-adoption-section`: "Adopciones recientes: Mascotas que esperan una familia" con decoraciones `wiveTop.png`, `adoptPlantas*`, `huellasShort.svg` y `<app-pets-carousel theme="light">`.
7. `<div class="next-steps-wrapper">` -> `app-next-steps-section`: "Tu próximo paso empieza aquí" (3 tarjetas `step1.jpg`, `step2.jpg`, `step3.jpg` y plantas/ola en el wrapper).
8. `app-help-huellitas-section`: "Cada pequeña ayuda puede cambiar una historia" (`min-height: 49rem`, fondo `helpHuellitas.png`).
9. `app-footer`: Footer oscuro (`$brand-20`) con logo, descripción y 4 columnas (*Explora*, *Sobre Huellitas*, *Accesos rápidos*, *Contacto*).

---

## 6. Capa Core (`src/app/core/`)

### Autenticación y Seguridad
* `core/auth/auth.service.ts`: Estado de sesión del usuario autenticado.
* `core/auth/auth.guard.ts`: `authGuard`, `publicGuard` y `onlyBannedGuard`.
* `core/interceptors/token.interceptor.ts`: Adjunta el token de autorización en las peticiones HTTP.

### Modelos (`core/models/`)
* `auth.model.ts`, `user.model.ts`, `pet.model.ts` (`PetReport`, `PetImage`, `PetCaracteristicas`, `ReporteMascotaPuntoMapa`, `Especie`, `Raza`, `Color`, `GetReportesFilters`), `chat.model.ts`, `comment.model.ts`, `flag.model.ts`, `notification.model.ts`.

### Servicios (`core/services/`)
* **Mascotas y Catálogos:** `pet.service.ts` (reportes REST con fallback de mocks locales cuando el backend no está disponible, puntos de mapa, especies, razas, colores, reportes por usuario).
* **Ubicación:** `location.service.ts` (apoyo con datos geográficos y `ubigeo-peru`).
* **Tiempo Real (WebSockets + REST):**
  * `chat.service.ts` y `chat-ws.service.ts`
  * `notification.service.ts` y `notification-ws.service.ts`
* **Interacciones Sociales y Moderación:** `comment.service.ts`, `mention.service.ts`, `flag.service.ts`.
* **Media, Config y UI:** `cloudinary.service.ts`, `config.service.ts`, `facebook.service.ts`, `toast.service.ts`, `core/theme/theme.service.ts`.

### Utilidades (`core/utils/`)
* `date.utils.ts` y `mention.utils.ts`.

---

## 7. Capa Shared (`src/app/shared/`)

### Componentes Reutilizables (`shared/components/`)
* **Navegación y Layout:** `topbar`, `navbar`, `footer`, `profile-dropdown`, `options-dropdown`, `tabs`, `separator`.
* **Tarjetas y Carruseles:** `pets-carousel` (carrusel reutilizable con `theme="dark" | "light"`), `pet-card`, `pet-card-badge` (`Perdido`, `Encontrado`, `En adopción`), `mini-pet-card`, `post-card-social`, `carousel-arrow-btn`.
* **Formularios y Controles:** `button`, `checkbox`, `select`, `label`, `code-input`, `date-picker`, `time-picker`.
* **Modales y Overlays:** `modal`, `auth-modal`, `location-filter-modal`, `flag-modal`, `image-viewer`, `image-carousel`, `mention-overlay`, `toast-container`.
* **Otros:** `avatar`, `badge`, `comment-item`, `notification-item`.

### Directivas (`shared/directives/`)
* `drag-scroll.directive.ts` (`appDragScroll`): Permite arrastrar horizontalmente los tracks de carruseles con el mouse.
* `mention-input.directive.ts`: Soporte de menciones `@usuario` en campos de texto.

### Pipes (`shared/pipes/`)
* `time-ago.pipe.ts`: Formato relativo de fechas.
* `mention-highlight.pipe.ts`: Resaltado de menciones en textos/comentarios.
* `select-options.pipe.ts`: Adaptación/filtrado de opciones para `app-select`.
