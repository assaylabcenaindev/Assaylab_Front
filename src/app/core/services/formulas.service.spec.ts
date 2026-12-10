import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { FormulasService } from './formulas.service';

describe('FormulasService', () => {
  let servicio: FormulasService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), FormulasService, provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(FormulasService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('filtra versiones por análisis', () => {
    servicio.listar('analisis-1').subscribe();
    const solicitud = http.expectOne((req) => req.url === '/api/v1/formulas' && req.params.get('analisisId') === 'analisis-1');
    expect(solicitud.request.method).toBe('GET');
    solicitud.flush([]);
  });

  it('envía los valores decimales como texto a la prueba del servidor', () => {
    servicio.probar('formula-1', { masa: '0.10', volumen: '3.00' }).subscribe();
    const solicitud = http.expectOne('/api/v1/formulas/formula-1/probar');
    expect(solicitud.request.method).toBe('POST');
    expect(solicitud.request.body).toEqual({ valores: { masa: '0.10', volumen: '3.00' } });
    solicitud.flush({ resultado: '0.0333', unidad: 'g/mL', formulaVersionId: 'formula-1' });
  });

  it('consulta usos de una variante con paginación sin modificarla', () => {
    servicio.usosVariante('variante-1', 2).subscribe();
    const solicitud = http.expectOne(req =>
      req.url === '/api/v1/formulas/variantes/variante-1/usos' && req.params.get('pagina') === '2');
    expect(solicitud.request.method).toBe('GET');
    solicitud.flush({ varianteId: 'variante-1', totalOrdenes: 0, totalInformes: 0,
      pagina: 2, haySiguiente: false, items: [], ordenes: [] });
  });
});
