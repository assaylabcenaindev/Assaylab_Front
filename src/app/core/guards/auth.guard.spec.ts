import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { authGuard, clientePortalGuard, noAuthGuard, permisoGuard, usuarioInternoGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';
import { UsuarioSesion } from '../models/auth.model';

describe('guards de autenticación y autorización', () => {
  let auth: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;
  const usuario = (requiereCambioClave = false, permisos: string[] = []): UsuarioSesion => ({
    id: 'u-1', nombre: 'Usuario', email: 'usuario@example.test', roles: ['CLIENTE'], permisos,
    requiereCambioClave,
  });

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', [
      'restaurarSesion', 'getCurrentUser', 'tienePermiso', 'isAuthenticated', 'rutaInicial', 'esClientePortal',
      'tieneAccesoPortal',
    ]);
    router = jasmine.createSpyObj<Router>('Router', ['createUrlTree']);
    router.createUrlTree.and.callFake((commands: unknown[]) => commands.join('/') as unknown as UrlTree);
    auth.rutaInicial.and.returnValue('/dashboard');
    TestBed.configureTestingModule({ providers: [
      { provide: AuthService, useValue: auth },
      { provide: Router, useValue: router },
      provideZonelessChangeDetection(),
    ] });
  });

  function ejecutar(guard: CanActivateFn, path: string, url = `/${path}`): Promise<unknown> {
    const resultado = TestBed.runInInjectionContext(() => guard(
      { routeConfig: { path } } as ActivatedRouteSnapshot,
      { url } as RouterStateSnapshot,
    ));
    return firstValueFrom(resultado as Observable<unknown>);
  }

  it('redirige al login cuando no puede restaurar la sesión', async () => {
    auth.restaurarSesion.and.returnValue(of(false));
    auth.getCurrentUser.and.returnValue(null);

    await ejecutar(authGuard, 'dashboard');

    expect(router.createUrlTree).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: '/dashboard' } });
  });

  it('obliga a cambiar la clave antes de acceder a una pantalla protegida', async () => {
    auth.restaurarSesion.and.returnValue(of(true));
    auth.getCurrentUser.and.returnValue(usuario(true));

    await ejecutar(authGuard, 'dashboard');

    expect(router.createUrlTree).toHaveBeenCalledWith(['/cambiar-clave']);
  });

  it('permite la pantalla de cambio de clave cuando está pendiente', async () => {
    auth.restaurarSesion.and.returnValue(of(true));
    auth.getCurrentUser.and.returnValue(usuario(true));

    const resultado = await ejecutar(authGuard, 'cambiar-clave');

    expect(resultado).toBeTrue();
  });

  it('deniega por permiso y redirige al dashboard', async () => {
    auth.restaurarSesion.and.returnValue(of(true));
    auth.getCurrentUser.and.returnValue(usuario());
    auth.tienePermiso.and.returnValue(false);

    const resultado = await ejecutar(permisoGuard('SOLICITUD_REGISTRAR'), 'solicitud');

    expect(resultado).toBe('/dashboard');
    expect(auth.tienePermiso).toHaveBeenCalledWith('SOLICITUD_REGISTRAR');
  });

  it('restaura la cookie antes de mostrar nuevamente el login', async () => {
    auth.restaurarSesion.and.returnValue(of(true));
    auth.getCurrentUser.and.returnValue(usuario());
    const resultado = await ejecutar(noAuthGuard, 'login');
    expect(resultado).toBe('/dashboard');
    expect(auth.restaurarSesion).toHaveBeenCalled();
  });

  it('redirige al cambio obligatorio cuando la cookie restaura esa sesión', async () => {
    auth.restaurarSesion.and.returnValue(of(true));
    auth.getCurrentUser.and.returnValue(usuario(true));
    auth.rutaInicial.and.returnValue('/cambiar-clave');

    expect(await ejecutar(noAuthGuard, 'login')).toBe('/cambiar-clave');
  });

  it('permite el login cuando no existe una sesión renovable', async () => {
    auth.restaurarSesion.and.returnValue(of(false));
    expect(await ejecutar(noAuthGuard, 'login')).toBeTrue();
  });

  it('permite el portal solamente a una cuenta cliente', async () => {
    auth.restaurarSesion.and.returnValue(of(true)); auth.tieneAccesoPortal.and.returnValue(true);
    expect(await ejecutar(clientePortalGuard, 'portal')).toBeTrue();
  });

  it('permite a una cuenta multirrol abrir directamente el portal sin perder el panel interno', async () => {
    auth.restaurarSesion.and.returnValue(of(true));
    auth.tieneAccesoPortal.and.returnValue(true); auth.esClientePortal.and.returnValue(false);

    expect(await ejecutar(clientePortalGuard, 'portal')).toBeTrue();
    expect(await ejecutar(usuarioInternoGuard, 'dashboard')).toBeTrue();
  });

  it('impide que un cliente abra el layout interno', async () => {
    auth.restaurarSesion.and.returnValue(of(true)); auth.esClientePortal.and.returnValue(true);
    expect(await ejecutar(usuarioInternoGuard, 'dashboard')).toBe('/portal/procesos');
  });
});
