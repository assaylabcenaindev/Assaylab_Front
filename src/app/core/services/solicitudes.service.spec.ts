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
  it('lista solicitudes desde la persistencia paginada', () => { service.listar().subscribe((pagina) => expect(pagina.total).toBe(1)); const request = http.expectOne('/api/v1/solicitudes?pagina=1&tamano=50'); expect(request.request.method).toBe('GET'); request.flush({ items: [{}], pagina: 1, tamano: 50, total: 1 }); });
  it('envía If-Match al editar una solicitud', () => { service.actualizar('sol-1', 4, { analisisIds: [] }).subscribe(); const request = http.expectOne('/api/v1/solicitudes/sol-1'); expect(request.request.headers.get('If-Match')).toBe('"4"'); expect(request.request.method).toBe('PUT'); request.flush({}); });
  it('valida una solicitud guardada', () => { service.validar('sol-1').subscribe(); const request = http.expectOne('/api/v1/solicitudes/sol-1/validar'); expect(request.request.method).toBe('POST'); request.flush({ completa: false, faltantes: ['analisis'] }); });
  it('conserva el UUID de cada muestra al cargar una solicitud persistida', () => {
    const muestraId = '0199b4aa-1000-7000-8000-000000000001';
    service.obtener('0199b4aa-1000-7000-8000-000000000002').subscribe((respuesta) => expect(respuesta.muestras[0].id).toBe(muestraId));
    const request = http.expectOne('/api/v1/solicitudes/0199b4aa-1000-7000-8000-000000000002');
    request.flush({ id: '0199b4aa-1000-7000-8000-000000000002', numeroOrden: 'SOL-1', estado: 'BORRADOR', clienteId: '0199b4aa-1000-7000-8000-000000000003', muestras: [{ id: muestraId, nombre: 'Agua' }], analisisIds: [], version: 1 });
  });
});
