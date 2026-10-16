import { UsuarioSesion } from '../models/auth.model';
import { esClientePortal, rutaInicialUsuario } from './ruta-inicial-usuario';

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
  it('prioriza el cambio obligatorio de contraseña', () => {
    expect(rutaInicialUsuario(usuario(['CLIENTE'], ['PORTAL_PROPIO'], true))).toBe('/cambiar-clave');
  });
});
