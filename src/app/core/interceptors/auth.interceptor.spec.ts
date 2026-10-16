import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { authInterceptor } from './auth.interceptor';
import { errorInterceptor } from './error.interceptor';
import { AuthService } from '../services/auth.service';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';

describe('Destino de credenciales', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [
    provideZonelessChangeDetection(),
    provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(),
    { provide: AuthService, useValue: { getAccessToken: () => 'token-de-prueba' } }
  ] }));
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  for (const [url, autorizado] of [
    ['/api/v1/solicitudes', true], ['/api/v1/portal/activar', false], ['/api/v10/solicitudes', false],
    ['https://externo.example.invalid/api/v1/solicitudes', false], ['/img/logo.png', false]
  ] as const) {
    it('limita el encabezado para ' + url, () => {
      TestBed.inject(HttpClient).get(url).subscribe();
      const request = TestBed.inject(HttpTestingController).expectOne(url);
      expect(request.request.headers.has('Authorization')).toBe(autorizado);
      request.flush({});
    });
  }
});

describe('Renovación antes del manejo global de 401', () => {
  let http: HttpTestingController;
  let token = 'token-inicial';
  const auth = {
    getAccessToken: () => token,
    renovarSesion: () => { token = 'token-renovado'; return of(true); },
    finalizarLogout: jasmine.createSpy('finalizarLogout'),
  };
  beforeEach(() => {
    token = 'token-inicial'; auth.finalizarLogout.calls.reset();
    TestBed.configureTestingModule({ providers: [
      provideZonelessChangeDetection(),
      provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])), provideHttpClientTesting(),
      { provide: AuthService, useValue: auth },
      { provide: MessageService, useValue: { clear: () => undefined, add: () => undefined } },
    ] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('renueva y reintenta antes de cerrar la sesión por un 401', () => {
    let respuesta: unknown;
    TestBed.inject(HttpClient).get('/api/v1/usuarios').subscribe((valor) => respuesta = valor);
    http.expectOne('/api/v1/usuarios').flush({}, { status: 401, statusText: 'No autorizado' });
    const reintento = http.expectOne('/api/v1/usuarios');
    expect(reintento.request.headers.get('Authorization')).toBe('Bearer token-renovado');
    reintento.flush({ ok: true });
    expect(respuesta).toEqual({ ok: true });
    expect(auth.finalizarLogout).not.toHaveBeenCalled();
  });

  it('no vuelve a navegar al login cuando la cookie de renovación no existe', () => {
    let errorRecibido = false;
    TestBed.inject(HttpClient).post('/api/v1/auth/refresh', {}, { withCredentials: true }).subscribe({
      error: () => errorRecibido = true,
    });

    http.expectOne('/api/v1/auth/refresh').flush({}, { status: 401, statusText: 'No autorizado' });

    expect(errorRecibido).toBeTrue();
    expect(auth.finalizarLogout).not.toHaveBeenCalled();
  });

  it('conserva el cierre global para un 401 protegido no recuperado', () => {
    let errorRecibido = false;
    TestBed.inject(HttpClient).get('/api/v1/usuarios', {
      headers: { 'X-AssayLab-Reintentado': '1' },
    }).subscribe({ error: () => errorRecibido = true });

    http.expectOne('/api/v1/usuarios').flush({}, { status: 401, statusText: 'No autorizado' });

    expect(errorRecibido).toBeTrue();
    expect(auth.finalizarLogout).toHaveBeenCalledTimes(1);
  });
});
