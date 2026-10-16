import { UsuarioSesion } from '../models/auth.model';

export function esClientePortal(usuario: UsuarioSesion | null): boolean {
  return !!usuario?.roles.includes('CLIENTE') && usuario.permisos.includes('PORTAL_PROPIO');
}

export function rutaInicialUsuario(usuario: UsuarioSesion | null): string {
  if (!usuario) return '/login';
  if (usuario.requiereCambioClave) return '/cambiar-clave';
  return esClientePortal(usuario) ? '/portal/procesos' : '/dashboard';
}
