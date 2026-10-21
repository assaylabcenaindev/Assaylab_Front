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
});
