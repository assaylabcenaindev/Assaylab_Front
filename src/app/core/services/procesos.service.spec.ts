import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProcesosService } from './procesos.service';

describe('ProcesosService · bandejas comerciales', () => {
  let api: ProcesosService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(ProcesosService); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('pide el historial filtrado y paginado en el servidor', () => {
    api.listar({ bandeja: 'finalizadas', page: 2, pageSize: 20, numeroOrden: ' COT-001 ' }).subscribe();
    const r = http.expectOne(req => req.url === '/api/v1/procesos');
    expect(r.request.params.get('bandeja')).toBe('finalizadas');
    expect(r.request.params.get('page')).toBe('2');
    expect(r.request.params.get('numeroOrden')).toBe('COT-001');
    r.flush({ items: [], total: 0, page: 2, pageSize: 20 });
  });
});
