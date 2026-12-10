/** Contrato consumidor de identidad T-002. No persiste tokens en el navegador. */
export interface LoginRequest { email: string; clave: string; }

export interface UsuarioSesion {
  id: string;
  nombre: string;
  email: string;
  roles: string[];
  permisos: string[];
  requiereCambioClave: boolean;
}

export interface LoginResponse { accessToken: string; expiresIn: number; usuario: UsuarioSesion; }
export interface CambioClaveRequest { claveActual: string; nuevaClave: string; }
export interface RecuperacionAceptada { mensaje: string; }
export interface UsuarioAdministrable {
  id: string;
  nombre: string;
  email: string;
  roles: string[];
  activo: boolean;
  requiereCambioClave: boolean;
}
export interface CrearUsuarioRequest {
  nombre: string;
  email: string;
  roles: string[];
  claveInicial: string;
}
export interface EditarUsuarioRequest { nombre: string; email: string; roles: string[]; activo: boolean; }
export interface ActualizarPerfilRequest { nombre: string; email: string; claveActual: string; nuevaClave?: string; }
export interface PerfilActualizado { usuario: UsuarioSesion; requiereReingreso: boolean; }
export interface RolPermisos {
  codigo: string;
  nombre: string;
  proposito: string;
  puede: string[];
  noPuede: string[];
  permisos: string[];
  personalizado?: boolean;
}

export interface PermisoSeleccionable {
  codigo: string;
  nombre: string;
  descripcion: string;
  sensible: boolean;
  requiere: string[];
  asignable: boolean;
}
export interface ModuloPermisos {
  codigo: string;
  nombre: string;
  permisos: PermisoSeleccionable[];
}
