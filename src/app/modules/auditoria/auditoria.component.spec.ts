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

  it('consulta opciones y una primera página de veinte eventos', () => {
    componente.ngOnInit();
    http.expectOne('/api/v1/auditoria/opciones').flush({ usuarios: [], acciones: [], entidades: [], roles: [], temas: [] });
    const consulta = http.expectOne((req) => req.url === '/api/v1/auditoria');
    expect(consulta.request.params.get('pagina')).toBe('1');
    expect(consulta.request.params.get('porPagina')).toBe('20');
    consulta.flush({ items: [], total: 0, pagina: 1, porPagina: 20, totalPaginas: 1, resumen: { total: 0, exitosos: 0, rechazados: 0, actores: 0 } });

    expect(componente.pagina?.total).toBe(0);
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

    const consulta = http.expectOne((req) => req.url === '/api/v1/auditoria');
    expect(consulta.request.params.get('usuario')).toBe('auditor@assaylab.com');
    expect(consulta.request.params.get('desde')).toBe('2026-11-01');
    expect(consulta.request.params.get('hasta')).toBe('2026-11-10');
    expect(consulta.request.params.get('tema')).toBe('informes');
    expect(consulta.request.params.get('resultado')).toBe('OK');
    consulta.flush({ items: [], total: 0, pagina: 1, porPagina: 20, totalPaginas: 1, resumen: { total: 0, exitosos: 0, rechazados: 0, actores: 0 } });
  });

  it('presenta JSON legible sin fallar ante valores antiguos no estructurados', () => {
    expect(componente.jsonLegible('{"estado":"APROBADO"}')).toContain('\n');
    expect(componente.jsonLegible('registro anterior')).toBe('registro anterior');
    expect(componente.jsonLegible(null)).toBe('Sin información registrada');
  });
});
