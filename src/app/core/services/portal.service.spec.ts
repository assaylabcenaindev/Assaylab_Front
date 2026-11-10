import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ERROR_SILENCIOSO } from '../interceptors/error.interceptor';
import { PortalService } from './portal.service';

describe('PortalService', () => {
  let servicio: PortalService; let http: HttpTestingController;
  beforeEach(() => { TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()] }); servicio = TestBed.inject(PortalService); http = TestBed.inject(HttpTestingController); });
  afterEach(() => http.verify());
  it('activa la cuenta sin incluir identidad de cliente', () => {
    servicio.activarCuenta('token-unico', 'ClaveSegura!2026').subscribe();
    const req = http.expectOne('/api/v1/portal/activar'); expect(req.request.body).toEqual({ token: 'token-unico', nuevaClave: 'ClaveSegura!2026' }); req.flush(null);
  });
  it('lista y obtiene únicamente mediante las rutas propias del portal', () => {
    servicio.listarProcesos().subscribe(); const lista = http.expectOne('/api/v1/portal/procesos'); expect(lista.request.method).toBe('GET'); expect(lista.request.context.get(ERROR_SILENCIOSO)).toBeTrue(); lista.flush([]);
    servicio.obtenerProceso('2026/001').subscribe(); const detalle = http.expectOne('/api/v1/portal/procesos/2026%2F001'); expect(detalle.request.method).toBe('GET'); detalle.flush({});
  });
  it('responde con decisión e idempotencia explícitas', () => {
    servicio.responderCotizacion('c-1', 'RECOTIZAR', 'Falta información', 'op-1').subscribe();
    const req = http.expectOne('/api/v1/portal/cotizaciones/c-1/respuesta');
    expect(req.request.headers.get('Idempotency-Key')).toBe('op-1');
    expect(req.request.body).toEqual({ decision: 'RECOTIZAR', comentario: 'Falta información' }); req.flush({});
  });
  it('descarga por el endpoint aislado del portal', () => {
    servicio.descargarCotizacion('c-1').subscribe(); const req = http.expectOne('/api/v1/portal/cotizaciones/c-1/documento');
    expect(req.request.responseType).toBe('blob'); req.flush(new Blob());
  });
  it('lista y descarga los informes emitidos del cliente', () => {
    servicio.listarInformes().subscribe();
    const lista = http.expectOne('/api/v1/portal/informes');
    expect(lista.request.method).toBe('GET'); expect(lista.request.context.get(ERROR_SILENCIOSO)).toBeTrue(); lista.flush([]);
    servicio.descargarInforme('i-1').subscribe();
    const archivo = http.expectOne('/api/v1/portal/informes/i-1/documento');
    expect(archivo.request.responseType).toBe('blob'); archivo.flush(new Blob());
  });
});
