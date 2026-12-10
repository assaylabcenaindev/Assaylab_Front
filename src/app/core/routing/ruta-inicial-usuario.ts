import { UsuarioSesion } from '../models/auth.model';

export function esClientePortal(usuario: UsuarioSesion | null): boolean {
  return tieneAccesoPortal(usuario) && usuario!.roles.every((rol) => rol === 'CLIENTE');
}

export function tieneAccesoPortal(usuario: UsuarioSesion | null): boolean {
  return !!usuario?.roles.includes('CLIENTE') && usuario.permisos.includes('PORTAL_PROPIO');
}

export function rutaInicialUsuario(usuario: UsuarioSesion | null): string {
  if (!usuario) return '/login';
  if (usuario.requiereCambioClave) return '/cambiar-clave';
  if (usuario.roles.length === 1 && usuario.roles.includes('AUDITOR')) return '/auditoria';
  if (usuario.roles.length === 1 && usuario.roles.includes('ANALISTA')) return '/ordenes-analista';
  if (usuario.roles.length > 0 && usuario.roles.every(rol => rol.startsWith('ROL_'))
    && usuario.permisos.includes('AUDITORIA_CONSULTAR')
    && usuario.permisos.every(permiso => ['AUDITORIA_CONSULTAR', 'NOTIFICACIONES_VER'].includes(permiso))) return '/auditoria';
  return esClientePortal(usuario) ? '/portal/procesos' : '/dashboard';
}
