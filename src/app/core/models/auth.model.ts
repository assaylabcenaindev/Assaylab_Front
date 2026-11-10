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
export interface EditarUsuarioRequest { nombre: string; roles: string[]; activo: boolean; }
export interface RolPermisos {
  codigo: string;
  nombre: string;
  proposito: string;
  puede: string[];
  noPuede: string[];
  permisos: string[];
}
