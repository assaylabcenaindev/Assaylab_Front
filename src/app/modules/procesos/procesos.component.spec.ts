import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of, Subject } from 'rxjs';
import { ProcesosComponent } from './procesos.component';
import { ProcesosService, ProcesoInterno } from '../../core/services/procesos.service';
import { CotizacionesService, CotizacionRespuesta } from '../../core/services/cotizaciones.service';
import { AuthService } from '../../core/services/auth.service';

describe('Reenvío con revisión comercial',()=>{
  it('prepara una nueva versión para revisar, sin enviar la misma revisión por correo',()=>{
    const procesos=jasmine.createSpyObj('ProcesosService',['reenviar','listar']);
    const cotizaciones=jasmine.createSpyObj('CotizacionesService',['crearNuevaVersion']);
    TestBed.configureTestingModule({imports:[ProcesosComponent],providers:[provideHttpClient(), provideHttpClientTesting(), provideZonelessChangeDetection(),provideRouter([]),
      {provide:ProcesosService,useValue:procesos},{provide:CotizacionesService,useValue:cotizaciones},
      {provide:AuthService,useValue:{tienePermiso:()=>true}}]});
    const c=TestBed.createComponent(ProcesosComponent).componentInstance;
    const p={solicitudId:'sol',numeroOrden:'interno',numeroDocumento:'4474-00-FQ1',cotizacionId:'cot',
      estadoCotizacion:'emitida',version:3} as ProcesoInterno;
    c.reenviar(p);
    expect(c.seleccionado).toBe(p);expect(c.motivo).toContain('nueva revisión');
    expect(procesos.reenviar).not.toHaveBeenCalled();
    expect(cotizaciones.crearNuevaVersion).not.toHaveBeenCalled();
  });
});

describe('Bandejas comerciales y PDF emitido', () => {
  let procesos: jasmine.SpyObj<ProcesosService>;
  let cotizaciones: jasmine.SpyObj<CotizacionesService>;
  let route: { snapshot: { data: { bandeja: string } } };
  const proceso = (): ProcesoInterno => ({
    solicitudId: 'sol', numeroOrden: 'interno', numeroDocumento: 'COT-SINTETICA', cotizacionId: 'cot-emitida',
    cotizacionVersion: 1, estadoCotizacion: 'Emitida', version: 7, clienteNombre: 'Cliente sintético',
    clienteIdentificacion: '0991234567001', estadoProceso: 'EnInforme', estadoSeguimiento: 'PAGADO',
    pagado: true, documentoId: 'pdf-conservado', total: 100,
  });
  beforeEach(() => {
    route = { snapshot: { data: { bandeja: 'seguimiento' } } };
    procesos = jasmine.createSpyObj('ProcesosService', ['listar', 'registrarPago', 'reenviar']);
    cotizaciones = jasmine.createSpyObj('CotizacionesService', ['crearNuevaVersion', 'descargarDocumento', 'vistaPrevia', 'emitir']);
    procesos.listar.and.returnValue(of({ items: [], total: 0, page: 1, pageSize: 20 }));
    TestBed.configureTestingModule({
      imports: [ProcesosComponent], providers: [provideHttpClient(), provideHttpClientTesting(), provideZonelessChangeDetection(), provideRouter([]),
        { provide: ActivatedRoute, useValue: route },
        { provide: ProcesosService, useValue: procesos }, { provide: CotizacionesService, useValue: cotizaciones },
        { provide: AuthService, useValue: { tienePermiso: () => true } }],
    });
  });

  it('consulta seguimiento en el servidor antes de paginar', () => {
    const c = TestBed.createComponent(ProcesosComponent).componentInstance;
    c.buscar(2);
    expect(procesos.listar).toHaveBeenCalledWith(jasmine.objectContaining({ bandeja: 'seguimiento', page: 2, pageSize: 20 }));
  });

  it('el historial muestra pagadas sin respuesta con acción de PDF y sin edición ni pago', () => {
    route.snapshot.data.bandeja = 'finalizadas';
    procesos.listar.and.returnValue(of({ items: [proceso()], total: 1, page: 1, pageSize: 20 }));
    const f = TestBed.createComponent(ProcesosComponent);
    f.detectChanges();
    expect(procesos.listar).toHaveBeenCalledWith(jasmine.objectContaining({ bandeja: 'finalizadas' }));
    const texto = f.nativeElement.textContent;
    expect(texto).toContain('Sin respuesta');
    expect(texto).toContain('Pagada');
    expect(texto).toContain('Ver PDF final');
    expect(texto).not.toContain('Rectificar pago');
    expect(texto).not.toContain('Preparar reenvío');
    expect(texto).not.toContain('Nueva versión');
  });

  it('abre únicamente el archivo conservado y libera su URL al cerrar', () => {
    route.snapshot.data.bandeja = 'finalizadas';
    const c = TestBed.createComponent(ProcesosComponent).componentInstance;
    spyOn(URL, 'createObjectURL').and.returnValue('blob:pdf-sintetico');
    const revocar = spyOn(URL, 'revokeObjectURL');
    cotizaciones.descargarDocumento.and.returnValue(of(new Blob(['pdf sintético'], { type: 'application/pdf' })));
    c.verPdfFinal(proceso());
    expect(cotizaciones.descargarDocumento).toHaveBeenCalledOnceWith('cot-emitida');
    expect(cotizaciones.vistaPrevia).not.toHaveBeenCalled();
    expect(c.vistaPdf).toBeDefined();
    c.cerrarPdf();
    expect(revocar).toHaveBeenCalledOnceWith('blob:pdf-sintetico');
    expect(c.vistaPdf).toBeUndefined();
  });

  it('no fabrica un PDF si el expediente histórico no conserva archivo', () => {
    route.snapshot.data.bandeja = 'finalizadas';
    const c = TestBed.createComponent(ProcesosComponent).componentInstance;
    c.verPdfFinal({ ...proceso(), documentoId: undefined });
    expect(cotizaciones.descargarDocumento).not.toHaveBeenCalled();
    expect(cotizaciones.vistaPrevia).not.toHaveBeenCalled();
    c.prepararVersion(proceso());
    c.prepararPago(proceso());
    expect(c.seleccionado).toBeUndefined();
    expect(c.pagoSeleccionado).toBeUndefined();
  });
  it('un precio pendiente solo abre vista previa identificada, nunca la descarga final', () => {
    route.snapshot.data.bandeja = 'finalizadas';
    const c = TestBed.createComponent(ProcesosComponent).componentInstance;
    spyOn(URL, 'createObjectURL').and.returnValue('blob:pendiente-sintetico');
    cotizaciones.vistaPrevia.and.returnValue(of(new Blob(['pendiente sintético'], { type: 'application/pdf' })));
    c.verPdfFinal({ ...proceso(), documentoId: undefined, preciosPendientes: true });
    expect(cotizaciones.vistaPrevia).toHaveBeenCalledOnceWith('cot-emitida');
    expect(cotizaciones.descargarDocumento).not.toHaveBeenCalled();
    expect(c.pdfSeleccionado?.preciosPendientes).toBeTrue();
  });

  it('cerrar una consulta PDF pendiente evita abrirla después', () => {
    route.snapshot.data.bandeja = 'finalizadas';
    const pendiente = new Subject<Blob>();
    cotizaciones.descargarDocumento.and.returnValue(pendiente);
    const crearUrl = spyOn(URL, 'createObjectURL');
    const c = TestBed.createComponent(ProcesosComponent).componentInstance;
    c.verPdfFinal(proceso()); c.cerrarPdf();
    pendiente.next(new Blob(['sintético']));
    expect(crearUrl).not.toHaveBeenCalled();
    expect(c.pdfSeleccionado).toBeUndefined();
  });

  it('conserva el comentario de recotización y abre el nuevo borrador sin emitir ni reenviar', () => {
    const c = TestBed.createComponent(ProcesosComponent).componentInstance;
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const p = { ...proceso(), pagado: false, estadoSeguimiento: 'CORRECCION_SOLICITADA',
      decisionCliente: 'RECOTIZAR', comentarioCliente: 'Cambiar el alcance solicitado.' };
    cotizaciones.crearNuevaVersion.and.returnValue(of({} as CotizacionRespuesta));
    c.prepararVersion(p);
    expect(c.motivo).toBe(p.comentarioCliente!);
    c.crearVersion();
    expect(cotizaciones.crearNuevaVersion).toHaveBeenCalledWith('cot-emitida', 7, p.comentarioCliente!, jasmine.any(String));
    expect(navegar).toHaveBeenCalledWith(['/cotizacion'], { queryParams: { numeroOrden: 'interno' } });
    expect(cotizaciones.emitir).not.toHaveBeenCalled();
    expect(procesos.reenviar).not.toHaveBeenCalled();
  });

  it('confirmar pago recarga pendientes e informa que la cotización pasó al historial', () => {
    const c = TestBed.createComponent(ProcesosComponent).componentInstance;
    procesos.registrarPago.and.returnValue(of({}));
    c.prepararPago({ ...proceso(), pagado: false, estadoProceso: 'Aprobada' });
    c.pago.pagado = true;
    c.registrarPago();
    expect(c.aviso).toContain('Finalizadas / Historial');
    expect(procesos.listar).toHaveBeenCalledWith(jasmine.objectContaining({ bandeja: 'seguimiento', page: 1 }));
  });
});
