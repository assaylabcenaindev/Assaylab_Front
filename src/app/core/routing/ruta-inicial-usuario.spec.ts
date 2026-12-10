import { UsuarioSesion } from '../models/auth.model';
import { esClientePortal, rutaInicialUsuario, tieneAccesoPortal } from './ruta-inicial-usuario';

describe('ruta inicial por tipo de usuario', () => {
  const usuario = (roles: string[], permisos: string[], requiereCambioClave = false): UsuarioSesion => ({
    id: 'u-1', nombre: 'Usuario', email: 'usuario@example.test', roles, permisos, requiereCambioClave,
  });
  it('envía al cliente activado a sus procesos', () => {
    expect(rutaInicialUsuario(usuario(['CLIENTE'], ['PORTAL_PROPIO']))).toBe('/portal/procesos');
  });
  it('no confunde un administrador con un cliente aunque tenga PORTAL_PROPIO', () => {
    const admin = usuario(['ADMIN'], ['PORTAL_PROPIO']);
    expect(esClientePortal(admin)).toBeFalse(); expect(rutaInicialUsuario(admin)).toBe('/dashboard');
  });
  it('mantiene el panel interno como inicio para una cuenta multirrol con acceso al portal', () => {
    const multirrol = usuario(['ADMIN', 'CLIENTE'], ['PORTAL_PROPIO']);
    expect(tieneAccesoPortal(multirrol)).toBeTrue();
    expect(esClientePortal(multirrol)).toBeFalse();
    expect(rutaInicialUsuario(multirrol)).toBe('/dashboard');
  });
  it('prioriza el cambio obligatorio de contraseña', () => {
    expect(rutaInicialUsuario(usuario(['CLIENTE'], ['PORTAL_PROPIO'], true))).toBe('/cambiar-clave');
  });
  it('envía al auditor personalizado a auditoría por sus permisos sin cambiar el inicio de perfiles mixtos', () => {
    expect(rutaInicialUsuario(usuario(['ROL_REVISOR'], ['AUDITORIA_CONSULTAR']))).toBe('/auditoria');
    expect(rutaInicialUsuario(usuario(['ROL_REVISOR'], ['AUDITORIA_CONSULTAR', 'SOLICITUD_REGISTRAR']))).toBe('/dashboard');
  });
});
