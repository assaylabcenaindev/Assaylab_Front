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
  it('renueva por cookie y repone la sesión', () => {
    service.renovarSesion().subscribe((ok) => expect(ok).toBeTrue());
    const solicitud = http.expectOne('/api/v1/auth/refresh'); expect(solicitud.request.withCredentials).toBeTrue(); solicitud.flush(respuesta);
    expect(service.tienePermiso('USUARIOS_GESTIONAR')).toBeTrue();
  });
});
