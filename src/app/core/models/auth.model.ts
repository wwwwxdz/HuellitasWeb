/**
 * DTO ligero de sesión devuelto por GET /api/v1/auth/me y POST /api/v1/auth/login.
 * Los datos extendidos del perfil (telefono, bio, ciudad, reportes, etc.)
 * se cargan bajo demanda desde GET /api/v1/usuarios/:id.
 */
export interface UsuarioSesion {
  id_usuario: string;
  nombre: string;
  email: string;
  foto_perfil: string | null;
  dni_verificado: boolean;
  esta_baneado: boolean;
  id_role: string;
  role?: Role;
  permisos: Permiso[];
  restricciones?: Restriccion[];
  latitud?: number | null;
  longitud?: number | null;
  radio?: number | null;
}

export type AuthUser = UsuarioSesion;
export type UsuarioSession = UsuarioSesion;

export interface Role {
  id_role: string;
  nombre: string;
  slug: string;
  color?: string;
  descripcion?: string;
  permisos?: Permiso[];
  creado_en?: string;
}

export interface Permiso {
  vista: string;
  acciones: string[];
}

export interface Restriccion {
  tipo: 'comentario' | 'publicacion' | 'perfil' | 'chat';
  hasta: string;
  razon: string;
  id_registro?: string;
  creado_en?: string;
  activo?: boolean;
}

export interface LoginResponse {
  token: string;
  usuario: UsuarioSesion;
}

export interface RegisterCodeResponse {
  message: string;
  code?: string;
}

export interface RegisterResponse {
  message: string;
}

export interface ResetPasswordPayload {
  identifier: string;
  code: string;
  new_password: string;
}
