import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SolicitudesService } from './solicitudes.service';

describe('SolicitudesService', () => {
  let service: SolicitudesService; let http: HttpTestingController;
  beforeEach(() => { TestBed.configureTestingModule({ providers: [SolicitudesService, provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()] }); service = TestBed.inject(SolicitudesService); http = TestBed.inject(HttpTestingController); });
  afterEach(() => http.verify());
  it('consulta el catálogo por caso de estudio', () => { service.analisisPorCaso('caso-1').subscribe(); const request = http.expectOne('/api/v1/catalogo/casos-estudio/caso-1/analisis'); expect(request.request.method).toBe('GET'); request.flush([]); });
  it('envía If-Match al editar una solicitud', () => { service.actualizar('sol-1', 4, { analisisIds: [] }).subscribe(); const request = http.expectOne('/api/v1/solicitudes/sol-1'); expect(request.request.headers.get('If-Match')).toBe('"4"'); expect(request.request.method).toBe('PUT'); request.flush({}); });
  it('valida una solicitud guardada', () => { service.validar('sol-1').subscribe(); const request = http.expectOne('/api/v1/solicitudes/sol-1/validar'); expect(request.request.method).toBe('POST'); request.flush({ completa: false, faltantes: ['analisis'] }); });
});
