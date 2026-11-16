import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuditoriaComponent } from './auditoria.component';

describe('AuditoriaComponent', () => {
  let componente: AuditoriaComponent;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AuditoriaComponent],
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()],
    });
    componente = TestBed.createComponent(AuditoriaComponent).componentInstance;
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('muestra los eventos aunque fallen el resumen y las opciones avanzadas', () => {
    componente.ngOnInit();
    http.expectNone('/api/v1/auditoria/filtros');
    const consulta = http.expectOne((req) => req.url === '/api/v1/auditoria/eventos');
    expect(consulta.request.params.get('pagina')).toBe('1');
    expect(consulta.request.params.get('porPagina')).toBe('20');
    const evento = { id: 'e-1', accion: 'CREACION' };
    consulta.flush({ items: [evento], siguiente: null });

    expect(componente.pagina?.items.length).toBe(1);
    expect(componente.cargando).toBeFalse();
    http.expectOne(req => req.url === '/api/v1/auditoria/resumen')
      .flush(null, { status: 503, statusText: 'Service Unavailable' });
    componente.alternarFiltros();
    http.expectOne('/api/v1/auditoria/filtros')
      .flush(null, { status: 503, statusText: 'Service Unavailable' });
    expect(componente.pagina?.items[0]?.id).toBe('e-1');
    expect(componente.errorOpciones).toBeTrue();
    expect(componente.error).toBe('');
  });

  it('combina usuario, fechas, tema y resultado al buscar', () => {
    componente.formulario.patchValue({
      usuario: 'auditor@assaylab.com',
      desde: '2026-11-01',
      hasta: '2026-11-10',
      tema: 'informes',
      resultado: 'OK',
    });
    componente.buscar();

    const consulta = http.expectOne((req) => req.url === '/api/v1/auditoria/eventos');
    expect(consulta.request.params.get('usuario')).toBe('auditor@assaylab.com');
    expect(consulta.request.params.get('desde')).toBe('2026-11-01');
    expect(consulta.request.params.get('hasta')).toBe('2026-11-10');
    expect(consulta.request.params.get('tema')).toBe('informes');
    expect(consulta.request.params.get('resultado')).toBe('OK');
    consulta.flush({ items: [], siguiente: null });
    http.expectOne(req => req.url === '/api/v1/auditoria/resumen').flush({});
  });

  it('presenta JSON legible sin fallar ante valores antiguos no estructurados', () => {
    expect(componente.jsonLegible('{"estado":"APROBADO"}')).toContain('\n');
    expect(componente.jsonLegible('registro anterior')).toBe('registro anterior');
    expect(componente.jsonLegible(null)).toBe('Sin información registrada');
  });
});
