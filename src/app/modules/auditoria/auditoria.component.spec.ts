import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuditoriaComponent } from './auditoria.component';

describe('AuditoriaComponent', () => {
  let componente: AuditoriaComponent;
  let http: HttpTestingController;
  let fixture: ComponentFixture<AuditoriaComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AuditoriaComponent],
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(AuditoriaComponent);
    componente = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('muestra los eventos aunque fallen el resumen y las opciones avanzadas', () => {
    componente.ngOnInit();
    http.expectOne('/api/v1/auditoria/filtros').flush(null, { status: 503, statusText: 'Service Unavailable' });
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

  it('solo con el nombre consulta todo el historial y conserva el huso horario explícito', () => {
    componente.formulario.controls.usuario.setValue('Persona sintética');
    componente.buscar();
    const consulta = http.expectOne(req => req.url === '/api/v1/auditoria/eventos');
    expect(consulta.request.params.get('usuario')).toBe('Persona sintética');
    expect(consulta.request.params.has('modulo')).toBeFalse();
    expect(consulta.request.params.has('operacion')).toBeFalse();
    expect(consulta.request.params.has('tipoRegistro')).toBeFalse();
    expect(consulta.request.params.get('desfaseMinutos')).toBe('-300');
    consulta.flush({ items: [], siguiente: null });
    http.expectOne(req => req.url === '/api/v1/auditoria/resumen').flush({});
  });

  it('combina persona, módulo, creación y rol, incluso cuando no hay resultados', () => {
    componente.formulario.patchValue({ usuario: 'Persona sintética', modulo: 'solicitudes', operacion: 'creacion', rol: 'SECRETARIA' });
    componente.buscar();
    const consulta = http.expectOne(req => req.url === '/api/v1/auditoria/eventos');
    for (const [clave, valor] of Object.entries({ usuario: 'Persona sintética', modulo: 'solicitudes', operacion: 'creacion', rol: 'SECRETARIA' }))
      expect(consulta.request.params.get(clave)).toBe(valor);
    consulta.flush({ items: [], siguiente: null });
    http.expectOne(req => req.url === '/api/v1/auditoria/resumen').flush({ total: 0 });
    expect(componente.pagina?.items.length).toBe(0);
    expect(componente.filtrosActivos.length).toBe(4);
    expect(componente.filtrosActivos.some(x => x.valor === 'Solicitudes y muestras')).toBeTrue();
  });

  it('separa acciones de cambios sin perder los demás filtros', () => {
    componente.formulario.patchValue({ usuario: 'Persona sintética', modulo: 'cotizaciones' });
    componente.seleccionarTipo('cambio');
    const consulta = http.expectOne(req => req.url === '/api/v1/auditoria/eventos');
    expect(consulta.request.params.get('tipoRegistro')).toBe('cambio');
    expect(consulta.request.params.get('modulo')).toBe('cotizaciones');
    expect(consulta.request.params.get('usuario')).toBe('Persona sintética');
    consulta.flush({ items: [], siguiente: null });
    http.expectOne(req => req.url === '/api/v1/auditoria/resumen').flush({});
  });

  it('rechaza fechas invertidas sin enviar la consulta', () => {
    componente.formulario.patchValue({ desde: '2026-11-30', hasta: '2026-11-01' });
    componente.buscar();
    http.expectNone(req => req.url === '/api/v1/auditoria/eventos');
    expect(componente.error).toContain('fecha inicial');
  });

  it('no confunde valores vacíos con datos que el evento no registró', () => {
    expect(componente.valorCambio(null, false)).toBe('No registrado en este evento');
    expect(componente.valorCambio(null, true)).toBe('Sin valor');
    expect(componente.valorCambio('false', true)).toBe('No');
    expect(componente.valorCambio('true', true)).toBe('Sí');
    expect(componente.etiquetaRoles('ADMIN,SECRETARIA,ROL_REVISOR')).toBe('ADMIN, SECRETARIA, REVISOR');
  });

  it('no exporta filtros editados pero todavía no aplicados', () => {
    componente.formulario.controls.usuario.setValue('Persona pendiente');
    componente.exportar();
    http.expectNone(req => req.url === '/api/v1/auditoria/exportar');
    expect(componente.filtrosSinAplicar).toBeTrue();
  });

  it('permite consultar la operación completa sin dejar filtros que oculten eventos relacionados', () => {
    componente.detalle = { id: 'evento', idCorrelacion: 'traza-sintetica' } as never;
    componente.formulario.patchValue({ usuario: 'Persona', modulo: 'informes', operacion: 'emision' });
    componente.verOperacionCompleta();
    const consulta = http.expectOne(req => req.url === '/api/v1/auditoria/eventos');
    expect(consulta.request.params.get('correlacion')).toBe('traza-sintetica');
    expect(consulta.request.params.has('usuario')).toBeFalse();
    expect(consulta.request.params.has('modulo')).toBeFalse();
    expect(componente.detalle).toBeNull();
    consulta.flush({ items: [], siguiente: null });
    http.expectOne(req => req.url === '/api/v1/auditoria/resumen').flush({});
  });

  it('presenta los cambios por campos y mantiene el detalle técnico cerrado al abrir el modal', () => {
    fixture.detectChanges();
    http.expectOne(req => req.url === '/api/v1/auditoria/eventos').flush({ items: [], siguiente: null });
    http.expectOne(req => req.url === '/api/v1/auditoria/resumen').flush({ total: 0 });
    http.expectOne('/api/v1/auditoria/filtros').flush({ usuarios: [], acciones: [], entidades: [], roles: [], temas: [] });
    componente.detalle = {
      id: 'evento-sintetico', ocurridoEn: '2026-12-01T02:30:00Z', actorNombre: 'Persona sintética',
      accion: 'MODIFICACION', accionEtiqueta: 'Modificación', tipoEntidad: 'Solicitud',
      entidadId: 'registro-sintetico', resultado: 'OK', rol: 'SECRETARIA', moduloEtiqueta: 'Solicitudes',
      cambios: [{ ruta: 'nombre', campo: 'Nombre', tipo: 'modificacion', antesRegistrado: true,
        despuesRegistrado: true, antes: 'Nombre anterior', despues: 'Nombre corregido' }],
      despuesJson: '{"nombre":"Nombre corregido"}',
    } as never;
    fixture.detectChanges();
    const modal: HTMLElement = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(modal.textContent).toContain('Nombre anterior');
    expect(modal.textContent).toContain('Nombre corregido');
    expect(modal.textContent).toContain('30-11-2026 / 09:30 pm');
    const detalles = modal.querySelector('details') as HTMLDetailsElement;
    expect(detalles.open).toBeFalse();
    expect(detalles.querySelector('summary')?.textContent).toContain('JSON técnico protegido');
  });
});
