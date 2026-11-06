import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PortalProcesoDetalle } from '../../../core/models/portal.model';
import { PortalService } from '../../../core/services/portal.service';
import { ProcesoPortalDetalleComponent } from './proceso-portal-detalle.component';

describe('ProcesoPortalDetalleComponent', () => {
  let portal: jasmine.SpyObj<PortalService>;
  const proceso: PortalProcesoDetalle = {
    numeroOrden: '2026-0001', estado: 'Cotizada', creadoEn: '2026-10-01', actualizadoEn: '2026-10-02',
    solicitud: { id: 's-1', estado: 'SolicitudAprobada', numeroRevision: 1, estadoRevision: 'Aprobada', puedeResponder: false, muestras: [{ nombre: 'Agua' }], analisis: [{ codigo: 'A-1', nombre: 'Humedad' }] },
    lineaTiempo: [{ fecha: '2026-10-01', titulo: 'Solicitud registrada' }],
    cotizaciones: [{ id: 'c-1', numeroVersion: 1, estado: 'Emitida', total: 20, subtotal: 20, descuento: 0, porcentajeImpuesto: 0, impuesto: 0, documentoDisponible: true, lineas: [], puedeResponder: true }],
  };
  beforeEach(() => { portal = jasmine.createSpyObj<PortalService>('PortalService', ['obtenerProceso', 'responderSolicitud', 'responderCotizacion', 'descargarCotizacion']); portal.obtenerProceso.and.returnValue(of(structuredClone(proceso))); TestBed.configureTestingModule({ imports: [ProcesoPortalDetalleComponent], providers: [provideZonelessChangeDetection(), provideRouter([]), { provide: PortalService, useValue: portal }, { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ numeroOrden: '2026-0001' }) } } }] }); });
  it('carga detalle, línea de tiempo y versión vigente', () => {
    const fixture = TestBed.createComponent(ProcesoPortalDetalleComponent); fixture.detectChanges();
    expect(portal.obtenerProceso).toHaveBeenCalledWith('2026-0001'); expect(fixture.nativeElement.textContent).toContain('Solicitud registrada'); expect(fixture.nativeElement.textContent).toContain('V1');
  });
  it('no solicita recotización sin comentario', () => {
    const componente = TestBed.createComponent(ProcesoPortalDetalleComponent).componentInstance; componente.ngOnInit(); componente.responder('RECOTIZAR');
    expect(portal.responderCotizacion).not.toHaveBeenCalled(); expect(componente.error).toContain('Explica');
  });
  it('envía observaciones de la solicitud con idempotencia', () => {
    const pendiente = structuredClone(proceso); pendiente.solicitud.estado = 'PendienteRevisionCliente'; pendiente.solicitud.estadoRevision = 'Pendiente'; pendiente.solicitud.puedeResponder = true;
    portal.obtenerProceso.and.returnValue(of(pendiente));
    portal.responderSolicitud.and.returnValue(of({ id: 'r-s-1', solicitudId: 's-1', numeroRevision: 1, estado: 'CorreccionSolicitada', comentario: 'Falta cantidad', respondidaEn: '2026-10-02' }));
    const componente = TestBed.createComponent(ProcesoPortalDetalleComponent).componentInstance; componente.ngOnInit(); componente.comentarioSolicitud = 'Falta cantidad'; componente.responderSolicitud('CORREGIR');
    expect(portal.responderSolicitud).toHaveBeenCalledWith('s-1', 'CORREGIR', 'Falta cantidad', jasmine.stringMatching(/^[0-9a-f-]{36}$/));
    expect(componente.proceso?.solicitud.puedeResponder).toBeFalse();
  });
  it('registra recotización con comentario e idempotencia', () => {
    portal.responderCotizacion.and.returnValue(of({ id: 'r-1', cotizacionId: 'c-1', decision: 'RECOTIZAR', comentario: 'Agregar dato', respondidaEn: '2026-10-03' }));
    const componente = TestBed.createComponent(ProcesoPortalDetalleComponent).componentInstance; componente.ngOnInit(); componente.comentario = 'Agregar dato'; componente.responder('RECOTIZAR');
    expect(portal.responderCotizacion).toHaveBeenCalledWith('c-1', 'RECOTIZAR', 'Agregar dato', jasmine.stringMatching(/^[0-9a-f-]{36}$/)); expect(componente.cotizacion?.puedeResponder).toBeFalse();
  });
  it('recarga al detectar una versión reemplazada', () => {
    portal.responderCotizacion.and.returnValue(throwError(() => ({ status: 409 })));
    const componente = TestBed.createComponent(ProcesoPortalDetalleComponent).componentInstance; componente.ngOnInit(); spyOn(window, 'confirm').and.returnValue(true); componente.responder('APROBAR');
    expect(portal.obtenerProceso).toHaveBeenCalledTimes(2); expect(componente.aviso).toContain('cambió');
  });
  it('descarga por el endpoint aislado y libera la URL temporal', () => {
    portal.descargarCotizacion.and.returnValue(of(new Blob(['pdf']))); spyOn(URL, 'createObjectURL').and.returnValue('blob:portal'); spyOn(URL, 'revokeObjectURL'); spyOn(HTMLAnchorElement.prototype, 'click');
    const componente = TestBed.createComponent(ProcesoPortalDetalleComponent).componentInstance; componente.ngOnInit(); componente.descargar();
    expect(portal.descargarCotizacion).toHaveBeenCalledWith('c-1'); expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:portal');
  });
});
