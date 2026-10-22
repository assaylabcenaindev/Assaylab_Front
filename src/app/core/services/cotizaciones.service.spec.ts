import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CotizacionesService } from './cotizaciones.service';

describe('CotizacionesService', () => {
  let servicio: CotizacionesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CotizacionesService,
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    servicio = TestBed.inject(CotizacionesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('crea el borrador desde una solicitud persistida', () => {
    servicio.crearDesdeSolicitud('solicitud-1').subscribe();

    const request = http.expectOne('/api/v1/solicitudes/solicitud-1/cotizaciones');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    request.flush({});
  });

  it('actualiza únicamente análisis, cantidades y parámetros comerciales', () => {
    servicio.actualizar('cotizacion-1', 7, {
      lineas: [{ analisisId: 'analisis-1', cantidad: 2.5 }],
      descuento: 3,
      porcentajeImpuesto: 0,
      vigenteHasta: '2026-10-31',
      observaciones: 'Documento de prueba',
    }).subscribe();

    const request = http.expectOne('/api/v1/cotizaciones/cotizacion-1');
    expect(request.request.method).toBe('PUT');
    expect(request.request.headers.get('If-Match')).toBe('"7"');
    expect(request.request.body).toEqual({
      lineas: [{ analisisId: 'analisis-1', cantidad: 2.5 }],
      descuento: 3,
      porcentajeImpuesto: 0,
      vigenteHasta: '2026-10-31',
      observaciones: 'Documento de prueba',
    });
    request.flush({});
  });

  it('recupera el historial persistido por número de orden', () => {
    servicio.listarPorNumeroOrden('2026-00001').subscribe();

    const request = http.expectOne('/api/v1/procesos/2026-00001/cotizaciones');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('emite con concurrencia e idempotencia explícitas', () => {
    servicio.emitir('cotizacion-1', 8, 'emision-estable-1').subscribe();

    const request = http.expectOne('/api/v1/cotizaciones/cotizacion-1/emitir');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('If-Match')).toBe('"8"');
    expect(request.request.headers.get('Idempotency-Key')).toBe('emision-estable-1');
    request.flush({});
  });

  it('crea una nueva versión con motivo, concurrencia e idempotencia', () => {
    servicio.crearNuevaVersion('cotizacion-1', 9, 'Agregar un análisis solicitado', 'recotizacion-1')
      .subscribe();

    const request = http.expectOne('/api/v1/cotizaciones/cotizacion-1/nueva-version');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('If-Match')).toBe('"9"');
    expect(request.request.headers.get('Idempotency-Key')).toBe('recotizacion-1');
    expect(request.request.body).toEqual({ motivo: 'Agregar un análisis solicitado' });
    request.flush({});
  });

  it('descarga el documento como archivo binario', () => {
    servicio.descargarDocumento('cotizacion-1').subscribe();

    const request = http.expectOne('/api/v1/cotizaciones/cotizacion-1/documento');
    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['%PDF-1.7'], { type: 'application/pdf' }));
  });
});
