# Guía de Autenticación Social (Google / Facebook) y Auto-Posteo en Facebook — Huellitas al Rescate (`HW`)

Documento de referencia sobre cómo funcionan **Continuar con Google**, **Continuar con Facebook** y la **publicación automática en la Página de Facebook**, incluyendo la comunicación entre el frontend (`HW`) y el backend (Go).

---

## 1. Principio de Seguridad y Arquitectura

* **Lo público vive en el frontend (`HW`):** únicamente `googleClientId` y `facebookAppId` en `src/environments/environment.ts` y `environment.development.ts`.
* **Lo privado vive en el backend (Go / Render):** secretos OAuth, validación de tokens contra Google/Facebook, creación de JWT de sesión y el `FB_PAGE_ACCESS_TOKEN` para publicar en la Página de Facebook.
* **Nunca** guardar tokens de página ni *Client Secrets* en el código del frontend ni en el repositorio.

---

## 2. Continuar con Facebook (`FacebookAuthService`)

### Flujo Frontend → Backend

```text
Usuario hace clic en "Continuar con Facebook" (login-form)
   │
   ▼
FacebookAuthService.requestAccessToken()
   ├─ Carga bajo demanda https://connect.facebook.net/es_LA/sdk.js (v20.0)
   ├─ Inicializa FB.init({ appId: environment.facebookAppId })
   └─ Abre popup oficial FB.login({ scope: 'public_profile,email' })
   │
   ▼  (devuelve access_token)
AuthService.loginWithFacebook(accessToken)
   │
   ▼  POST /api/v1/auth/facebook  { "access_token": "..." }
Backend (Go)
   ├─ Valida el token en Graph API:
   │  GET https://graph.facebook.com/v20.0/me?fields=id,name,email,picture.type(large)&access_token=...
   ├─ Busca al usuario en BD por email (case-insensitive)
   │  ├─ Si existe: verifica baneo y actualiza foto_perfil si no tiene
   │  └─ Si no existe: crea la cuenta automáticamente con rol usuario
   └─ Devuelve LoginResponse { token, usuario }
   │
   ▼
LoginFormComponent.handleLoginSuccess(res)
   └─ Guarda JWT/usuario en localStorage y redirige a returnUrl (o '/')
```

### Archivos en el Frontend (`HW`)
* **Configuración:** `facebookAppId` en `src/environments/environment.ts` y `environment.development.ts`.
* **SDK & Popup:** `src/app/core/services/facebook-auth.service.ts` (`FacebookAuthService`).
* **Llamada HTTP:** `AuthService.loginWithFacebook(accessToken)` en `src/app/core/auth/auth.service.ts`.
* **UI:** `src/app/features/auth/components/login-form/` (`onFacebookLogin()`, signal `isFacebookLoading`).

### Configuración requerida en Meta for Developers
1. **App de Login:** usar el App ID configurado en `environment*.ts`.
2. **Inicio de sesión con Facebook → Configuración:**
   * `Iniciar sesión con el SDK para JavaScript`: **Sí**.
   * `Dominios permitidos para el SDK de JavaScript`: `https://huellitasalrescate.netlify.app` y `http://localhost:4200`.
3. **Configuración básica:** Dominios de la app (`huellitasalrescate.netlify.app`), URL de privacidad y URL de eliminación de datos; luego cambiar estado a **Publicado / Activo**.

---

## 3. Continuar con Google (`GoogleAuthService`)

### Flujo Frontend → Backend
1. `GoogleAuthService.requestAccessToken()` (`src/app/core/services/google-auth.service.ts`) carga bajo demanda `https://accounts.google.com/gsi/client` y abre `google.accounts.oauth2.initTokenClient` con `scope: 'openid email profile'` y `prompt: 'select_account'`.
2. Envía el `access_token` a `AuthService.loginWithGoogle(accessToken)` → `POST /api/v1/auth/google` `{ "access_token": "..." }`.
3. El backend valida el token en `https://www.googleapis.com/oauth2/v3/userinfo` (exigiendo `email_verified: true`), busca o crea el usuario por `email` y devuelve `LoginResponse { token, usuario }`.

### Unificación de Cuentas por Correo
Si un usuario tiene el **mismo correo** en registro tradicional, Google y Facebook, el backend busca por `email` (case-insensitive) e inicia sesión en **la misma cuenta**, evitando duplicados y conservando sus reportes, chats y favoritos.

### Configuración requerida en Google Cloud
* **Google Auth Platform → Clientes → OAuth Web (`googleClientId`):**
  * **Orígenes de JavaScript autorizados:** `https://huellitasalrescate.netlify.app` y `http://localhost:4200` (sin `/` al final).
* **Público:** Estado **En producción**.

---

## 4. Auto-Posteo en la Página de Facebook (Backend-Only)

La publicación automática al crear un reporte (`POST /api/v1/reportes`) **no se ejecuta desde el frontend**. Se ejecuta en segundo plano desde el backend (Go) usando una *goroutine* para no exponer el `Page Access Token` ni bloquear la respuesta al usuario.

### Variables de Entorno en el Servidor (Render / `.env` del Backend)
| Variable | Descripción | Ejemplo / Valor |
| :--- | :--- | :--- |
| `FB_PAGE_ID` | ID numérico de la Página de Facebook | `61598016173609` |
| `FB_PAGE_ACCESS_TOKEN` | Token permanente generado desde Meta Business Suite (Usuario del sistema) | *(secreto en Render)* |
| `FRONTEND_URL` | URL pública del frontend para armar el enlace del reporte | `https://huellitasalrescate.netlify.app` |

### Cómo obtiene Meta el Token Permanente (cuando se cambie o cree una página)
1. En **Meta Business Suite → Configuración del negocio**:
   * Vincular la **Página** en *Cuentas → Páginas* y la **App de negocios** en *Cuentas → Apps*.
   * En *Usuarios → Usuarios del sistema*, asignar tanto la **Página** (permiso *Contenido / Administrar página*) como la **App** (*Administrar app*).
   * Generar token con caducidad **Nunca** y permisos: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`.
2. Si se usa un *System User Token*, el backend puede obtener el *Page Access Token* específico consultando `GET https://graph.facebook.com/v20.0/{FB_PAGE_ID}?fields=access_token&access_token={FB_PAGE_ACCESS_TOKEN}`.

### Flujo de Publicación en Graph API (`v20.0`)
* **0 fotos:** `POST /{FB_PAGE_ID}/feed` con `message` (incluyendo enlace `{FRONTEND_URL}/pets/reports/detail/{id_reporte_mascota}`).
* **1 foto:** `POST /{FB_PAGE_ID}/photos` con `url`, `caption` y `published=true`.
* **2 a 4 fotos:** subir cada imagen a `POST /{FB_PAGE_ID}/photos` con `published=false` para obtener su `id` (`media_fbid`), y luego crear el post en `POST /{FB_PAGE_ID}/feed` con `message` y `attached_media`.
