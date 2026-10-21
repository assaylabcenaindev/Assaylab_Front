import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ResultadosService } from './resultados.service';

describe('ResultadosService', () => {
  let servicio: ResultadosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(ResultadosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('conserva ETag y valores como texto al guardar', () => {
    servicio.guardar('r-1', { masa: '0.100' }, '"7"', 'f-1').subscribe((respuesta) => expect(respuesta.etag).toBe('"8"'));
    const solicitud = http.expectOne('/api/v1/resultados/r-1');
    expect(solicitud.request.method).toBe('PUT');
    expect(solicitud.request.headers.get('If-Match')).toBe('"7"');
    expect(solicitud.request.body).toEqual({ formulaVersionId: 'f-1', valores: { masa: '0.100' } });
    solicitud.flush({ resultadoId: 'r-1', campos: [] }, { headers: { ETag: '"8"' } });
  });

  it('envía una corrección con motivo y control de concurrencia', () => {
    servicio.corregir('r-1', 'Lectura verificada', { valor: '10.80' }, '"8"')
      .subscribe((respuesta) => expect(respuesta.etag).toBe('"9"'));
    const solicitud = http.expectOne('/api/v1/resultados/r-1/correcciones');
    expect(solicitud.request.method).toBe('POST');
    expect(solicitud.request.headers.get('If-Match')).toBe('"8"');
    expect(solicitud.request.body).toEqual({ motivo: 'Lectura verificada', valores: { valor: '10.80' } });
    solicitud.flush({ resultadoId: 'r-1', campos: [], correcciones: [] }, { headers: { ETag: '"9"' } });
  });
});
