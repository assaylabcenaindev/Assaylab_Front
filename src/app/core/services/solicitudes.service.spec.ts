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
  it('consulta todos los análisis con una variante activa', () => { service.analisisDisponibles().subscribe(); const request = http.expectOne('/api/v1/catalogo/analisis-disponibles'); expect(request.request.method).toBe('GET'); request.flush([]); });
  it('consulta veinte análisis por página y busca por código o nombre', () => { service.analisisDisponiblesPaginados(2, 20, 'Cenizas').subscribe((pagina) => expect(pagina.total).toBe(21)); const request = http.expectOne('/api/v1/catalogo/analisis-disponibles/pagina?pagina=2&tamano=20&buscar=Cenizas'); expect(request.request.method).toBe('GET'); request.flush({ items: [{}], pagina: 2, tamano: 20, total: 21 }); });
  it('lista solicitudes desde la persistencia paginada', () => { service.listar().subscribe((pagina) => expect(pagina.total).toBe(1)); const request = http.expectOne('/api/v1/solicitudes?pagina=1&tamano=20'); expect(request.request.method).toBe('GET'); request.flush({ items: [{}], pagina: 1, tamano: 20, total: 1 }); });
  it('filtra solicitudes por etapa y texto', () => { service.listar(2, 20, 'Cliente', 'borradores').subscribe(); const request = http.expectOne('/api/v1/solicitudes?pagina=2&tamano=20&filtro=Cliente&grupoEstado=borradores'); expect(request.request.method).toBe('GET'); request.flush({ items: [], pagina: 2, tamano: 20, total: 0 }); });
  it('envía los filtros de pendientes al servidor sin descargar todas las solicitudes', () => {
    service.listar(2, 20, '', 'pendientesCotizacion', { cliente: '  Cliente & socios  ', identificacion: '0991234567001', numeroOrden: '2026-00001' }).subscribe();
    const request = http.expectOne((r) => r.url.startsWith('/api/v1/solicitudes?'));
    const url = new URL(request.request.url, 'http://localhost');
    expect(url.searchParams.get('pagina')).toBe('2');
    expect(url.searchParams.get('tamano')).toBe('20');
    expect(url.searchParams.get('grupoEstado')).toBe('pendientesCotizacion');
    expect(url.searchParams.get('cliente')).toBe('Cliente & socios');
    expect(url.searchParams.get('identificacion')).toBe('0991234567001');
    expect(url.searchParams.get('numeroOrden')).toBe('2026-00001');
    request.flush({ items: [], pagina: 2, tamano: 20, total: 0 });
  });
  it('envía If-Match al editar una solicitud', () => { service.actualizar('sol-1', 4, { analisisIds: [] }).subscribe(); const request = http.expectOne('/api/v1/solicitudes/sol-1'); expect(request.request.headers.get('If-Match')).toBe('"4"'); expect(request.request.method).toBe('PUT'); request.flush({}); });
  it('elimina un borrador enviando su versión con If-Match', () => { service.eliminarBorrador('sol-1', 4).subscribe(); const request = http.expectOne('/api/v1/solicitudes/sol-1'); expect(request.request.headers.get('If-Match')).toBe('"4"'); expect(request.request.method).toBe('DELETE'); request.flush(null); });
  it('valida una solicitud guardada y recibe la versión actualizada', () => { service.validar('sol-1').subscribe((respuesta) => expect(respuesta.version).toBe(7)); const request = http.expectOne('/api/v1/solicitudes/sol-1/validar'); expect(request.request.method).toBe('POST'); request.flush({ completa: false, faltantes: ['analisis'], version: 7 }); });
  it('envía el contrato S09 con enums de cadena y fechas ISO', () => {
    service.crear({
      cliente: { identificacion: '0991234567001', razonSocial: 'Cliente de prueba', celular: '0990000000' },
      datosInforme: { razonSocial: 'Informe de prueba', destinatario: 'Calidad' },
      entrega: { formaInforme: 'fisicoYDigital', fechaEnvio: '2026-02-01' },
      numeroOfertaServicios: 'OFERTA-PRUEBA-001',
      muestras: [{ nombre: 'Producto', conservacion: 'refrigeracion', superficie: { aplica: true, tipo: 'inerte' } }],
      analisisIds: [],
    }).subscribe();
    const request = http.expectOne('/api/v1/solicitudes');
    expect(request.request.body.entrega.formaInforme).toBe('fisicoYDigital');
    expect(request.request.body.muestras[0].conservacion).toBe('refrigeracion');
    expect(request.request.body.entrega.fechaEnvio).toBe('2026-02-01');
    request.flush({});
  });
  it('conserva el UUID de cada muestra al cargar una solicitud persistida', () => {
    const muestraId = '0199b4aa-1000-7000-8000-000000000001';
    service.obtener('0199b4aa-1000-7000-8000-000000000002').subscribe((respuesta) => expect(respuesta.muestras[0].id).toBe(muestraId));
    const request = http.expectOne('/api/v1/solicitudes/0199b4aa-1000-7000-8000-000000000002');
    request.flush({ id: '0199b4aa-1000-7000-8000-000000000002', numeroOrden: 'SOL-1', estado: 'BORRADOR', clienteId: '0199b4aa-1000-7000-8000-000000000003', muestras: [{ id: muestraId, nombre: 'Agua' }], analisisIds: [], version: 1 });
  });
  it('envía fechas mensuales y otros parámetros sin inventar fechas DateOnly', () => {
    service.actualizarTrazabilidad('sol-1', 4, [{
      muestraId: 'm-1', fechaElaboracion: '09/2026', fechaVencimiento: '2028-09',
      fechaRecepcion: '2026-09-24', periodoEnsayo: '2026-09-24 — 2026-09-25',
      organolepticos: { otros: [{ parametro: 'Consistencia', resultado: 'Espesa' }] },
    }]).subscribe();
    const r = http.expectOne('/api/v1/solicitudes/sol-1/muestras/trazabilidad');
    const m = r.request.body.muestras[0];
    expect(m.fechaElaboracion).toBeNull();
    expect(m.fechaVencimiento).toBeNull();
    expect(m.fechaRecepcion).toBe('2026-09-24');
    expect(m.datosDocumentales.fechaElaboracion).toBe('09/2026');
    expect(m.organolepticos.otros[0].parametro).toBe('Consistencia');
    r.flush({});
  });
  it('actualiza identificación en OT con versión de Solicitud y precisión documental', () => {
    service.actualizarMuestraOrden('ot-1', 'identificacion', 7,
      [{ muestraId: 'm', fechaElaboracion: '2026-09', responsableToma: 'Cliente' }]).subscribe();
    const r = http.expectOne('/api/v1/ot/ot-1/muestras/identificacion');
    expect(r.request.headers.get('If-Match')).toBe('"7"');
    expect(r.request.body.muestras[0]).toEqual({
      muestraId: 'm', fechaElaboracion: null, responsableToma: 'Cliente',
      datosDocumentales: { fechaElaboracion: '2026-09', responsableToma: 'Cliente' },
    });
    r.flush({});
  });
  it('recepción en OT no incorpora un objeto documental vacío ni campos de identificación', () => {
    service.actualizarMuestraOrden('ot-1', 'recepcion', 8,
      [{ muestraId: 'm', contenidoDeclarado: '100 g', temperaturaRecepcion: '20 °C' }]).subscribe();
    const r = http.expectOne('/api/v1/ot/ot-1/muestras/recepcion');
    expect(r.request.body.muestras[0]).toEqual({ muestraId: 'm', contenidoDeclarado: '100 g', temperaturaRecepcion: '20 °C' });
    r.flush({});
  });
});
