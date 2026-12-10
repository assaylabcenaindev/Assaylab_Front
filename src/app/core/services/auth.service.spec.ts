import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService; let http: HttpTestingController;
  const respuesta = { accessToken: 'solo-memoria', expiresIn: 900, usuario: { id: 'id-1', nombre: 'Administración', email: 'admin@local.test', roles: ['ADMIN'], permisos: ['USUARIOS_GESTIONAR'], requiereCambioClave: false } };
  beforeEach(() => { TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideRouter([]), provideHttpClient(), provideHttpClientTesting()] }); service = TestBed.inject(AuthService); http = TestBed.inject(HttpTestingController); });
  afterEach(() => http.verify());
  it('mantiene el token exclusivamente en memoria al iniciar sesión', () => {
    service.login({ email: 'admin@local.test', clave: 'secreto-no-persistido' }).subscribe();
    const solicitud = http.expectOne('/api/v1/auth/login'); expect(solicitud.request.withCredentials).toBeTrue(); solicitud.flush(respuesta);
    expect(service.getAccessToken()).toBe('solo-memoria'); expect(localStorage.getItem('access_token')).toBeNull();
  });
  it('retira el token y el usuario al actualizar credenciales del perfil', () => {
    service.login({ email: 'admin@local.test', clave: 'Sintetica!2026' }).subscribe();
    http.expectOne('/api/v1/auth/login').flush(respuesta);
    service.actualizarPerfil({ nombre: 'Nombre', email: 'nuevo@example.test', claveActual: 'Sintetica!2026' }).subscribe();
    const r = http.expectOne('/api/v1/auth/perfil');
    expect(r.request.method).toBe('PUT');
    expect(r.request.withCredentials).toBeTrue();
    r.flush({ usuario: { ...respuesta.usuario, email: 'nuevo@example.test' }, requiereReingreso: true });
    expect(service.getAccessToken()).toBeNull();
    expect(service.getCurrentUser()).toBeNull();
  });
  it('una renovación tardía no restaura una sesión que ya se cerró', () => {
    const resultados: boolean[] = [];
    service.renovarSesion().subscribe(ok => resultados.push(ok));
    const pendiente = http.expectOne('/api/v1/auth/refresh');
    service.finalizarLogout(false);
    pendiente.flush(respuesta);
    expect(resultados).toEqual([false]);
    expect(service.isAuthenticated()).toBeFalse();
  });
  it('el cambio de contraseña también cierra la sesión local', () => {
    service.login({ email: 'admin@local.test', clave: 'Sintetica!2026' }).subscribe();
    http.expectOne('/api/v1/auth/login').flush(respuesta);
    service.cambiarClave({ claveActual: 'Sintetica!2026', nuevaClave: 'NuevaSintetica!2026' }).subscribe();
    http.expectOne('/api/v1/auth/cambiar-clave').flush(null);
    expect(service.isAuthenticated()).toBeFalse();
  });
  it('renueva por cookie y repone la sesión', () => {
    service.renovarSesion().subscribe((ok) => expect(ok).toBeTrue());
    const solicitud = http.expectOne('/api/v1/auth/refresh'); expect(solicitud.request.withCredentials).toBeTrue(); solicitud.flush(respuesta);
    expect(service.tienePermiso('USUARIOS_GESTIONAR')).toBeTrue();
  });
  it('comparte una sola rotación de cookie entre renovaciones concurrentes', () => {
    const resultados: boolean[] = [];
    service.renovarSesion().subscribe((ok) => resultados.push(ok));
    service.renovarSesion().subscribe((ok) => resultados.push(ok));
    const solicitudes = http.match('/api/v1/auth/refresh');
    expect(solicitudes.length).toBe(1);
    solicitudes[0].flush(respuesta);
    expect(resultados).toEqual([true, true]);
  });
  it('solicita recuperación sin esperar un token en la respuesta', () => {
    service.solicitarRecuperacion('usuario@prueba.local').subscribe((r) => expect(r.mensaje).toContain('cuenta'));
    const solicitud = http.expectOne('/api/v1/auth/recuperar');
    expect(solicitud.request.body).toEqual({ email: 'usuario@prueba.local' });
    solicitud.flush({ mensaje: 'Si la cuenta existe, se enviaron las instrucciones.' });
  });
  it('envía el token de un solo uso únicamente al restablecer', () => {
    service.restablecerClave('token-temporal', 'NuevaClaveSegura!2026').subscribe();
    const solicitud = http.expectOne('/api/v1/auth/restablecer');
    expect(solicitud.request.body).toEqual({ token: 'token-temporal', nuevaClave: 'NuevaClaveSegura!2026' });
    solicitud.flush(null);
  });
  it('cancela una renovación bloqueada y permite restaurar la sesión de nuevo', () => {
    jasmine.clock().install();
    try {
      const resultados: boolean[] = [];
      service.restaurarSesion().subscribe((ok) => resultados.push(ok));
      const solicitud = http.expectOne('/api/v1/auth/refresh');
      jasmine.clock().tick(20001);
      expect(solicitud.cancelled).toBeTrue();
      expect(resultados).toEqual([false]);
      expect(service.isAuthenticated()).toBeFalse();
      service.restaurarSesion().subscribe((ok) => resultados.push(ok));
      http.expectOne('/api/v1/auth/refresh').flush(respuesta);
      expect(resultados).toEqual([false, true]);
    } finally { jasmine.clock().uninstall(); }
  });

});
