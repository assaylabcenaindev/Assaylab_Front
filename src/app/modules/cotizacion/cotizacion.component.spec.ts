import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import {
  CotizacionRespuesta,
  CotizacionesService,
} from '../../core/services/cotizaciones.service';
import {
  AnalisisCatalogo,
  SolicitudRespuesta,
  SolicitudesService,
} from '../../core/services/solicitudes.service';
import { CotizacionComponent } from './cotizacion.component';
import { AuthService } from '../../core/services/auth.service';

describe('CotizacionComponent', () => {
  let cotizacionesApi: jasmine.SpyObj<CotizacionesService>;
  let solicitudesApi: jasmine.SpyObj<SolicitudesService>;

  const solicitudCompleta: SolicitudRespuesta = {
    id: 'sol-1',
    numeroOrden: '2026-00001',
    estado: 'SOLICITUDAPROBADA',
    clienteId: 'cli-1',
    cliente: {
      id: 'cli-1',
      identificacion: '0991234567001',
      razonSocial: 'Cliente de prueba',
    },
    datosInforme: {},
    entrega: {},
    casoEstudioId: 'caso-1',
    muestras: [],
    analisisIds: ['analisis-1'],
    version: 2,
  };

  const catalogo: AnalisisCatalogo[] = [{
    id: 'analisis-1',
    codigo: 'A-001',
    nombre: 'Análisis de prueba',
    tipo: 'fisicoquimico',
    metodoNorma: 'MÉTODO DE PRUEBA',
    unidad: 'mg/L',
    referencia: 'REFERENCIA DE PRUEBA',
    tieneFormula: false,
    precioVigente: 10,
  }];

  const borrador: CotizacionRespuesta = {
    id: 'cot-1',
    solicitudId: 'sol-1',
    numeroOrden: '2026-00001',
    numeroVersion: 1,
    estado: 'borrador',
    cliente: {
      identificacion: '0991234567001',
      razonSocial: 'Cliente de prueba',
    },
    lineas: [{
      id: 'linea-1',
      analisisId: 'analisis-1',
      codigo: 'A-001',
      descripcion: 'Análisis de prueba',
      metodoNorma: 'MÉTODO DE PRUEBA',
      formulaVersionId: 'formula-1',
      unidad: 'mg/L',
      cantidad: 2,
      precioUnitario: 10,
      subtotal: 20,
    }],
    subtotal: 20,
    descuento: 0,
    porcentajeImpuesto: 0,
    impuesto: 0,
    total: 20,
    version: 3,
  };

  beforeEach(() => {
    cotizacionesApi = jasmine.createSpyObj<CotizacionesService>(
      'CotizacionesService',
      [
        'crearDesdeSolicitud',
        'obtener',
        'listarPorNumeroOrden',
        'actualizar',
        'emitir',
        'crearNuevaVersion',
        'descargarDocumento',
        'formulas',
        'vistaPrevia',
        'datosDocumento',
        'guardarDatos',
      ],
    );
    cotizacionesApi.formulas.and.returnValue(of([{id:'formula-1',analisisId:'analisis-1',nombre:'Análisis de prueba',
      numeroVersion:1,metodoNorma:'MÉTODO DE PRUEBA',unidadResultado:'mg/L',soloCotizacion:false}]));
    solicitudesApi = jasmine.createSpyObj<SolicitudesService>(
      'SolicitudesService',
      ['listar', 'analisisPorCaso', 'analisisDisponibles'],
    );
    solicitudesApi.listar.and.returnValue(of({
      items: [solicitudCompleta],
      pagina: 1,
      tamano: 20,
      total: 1,
    }));
    solicitudesApi.analisisPorCaso.and.returnValue(of(catalogo));
    solicitudesApi.analisisDisponibles.and.returnValue(of(catalogo));

    TestBed.configureTestingModule({
      imports: [CotizacionComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(),
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: CotizacionesService, useValue: cotizacionesApi },
        { provide: SolicitudesService, useValue: solicitudesApi },
        { provide: AuthService, useValue: { tienePermiso: () => false } },
      ],
    });
  });

  it('lista únicamente solicitudes aprobadas por el cliente al iniciar', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;

    componente.ngOnInit();

    expect(solicitudesApi.listar).toHaveBeenCalledWith(1, 20, '', 'pendientesCotizacion', {});
    expect(componente.solicitudes.map((solicitud) => solicitud.id)).toEqual(['sol-1']);
  });

  it('encuentra Tabla Nutricional por nombre o código aunque ya esté agregada, sin duplicarla', () => {
    const c = TestBed.createComponent(CotizacionComponent).componentInstance;
    const tabla = { ...catalogo[0], id: 'tabla-nutricional', codigo: 'TN', nombre: 'Tabla Nutricional', precioVigente: 5 };
    c.catalogo = [tabla];
    c.filtroAnalisis = 'tabla nutricional';
    expect(c.catalogoFiltrado).toEqual([tabla]);
    c.analisisNuevoId = tabla.id;
    c.agregarAnalisis();
    expect(c.lineas.length).toBe(1);
    expect(c.yaAgregado(tabla.id)).toBeTrue();
    expect(c.catalogoFiltrado).toEqual([tabla]);
    c.filtroAnalisis = 'TN';
    expect(c.catalogoFiltrado).toEqual([tabla]);
    c.analisisNuevoId = tabla.id;
    c.agregarAnalisis();
    expect(c.lineas.length).toBe(1);
    expect(c.lineas.at(0).get('precioUnitario')?.value).toBe(5);
  });

  it('permite buscar productos sin distinguir tildes', () => {
    const c = TestBed.createComponent(CotizacionComponent).componentInstance;
    c.catalogo = [{ ...catalogo[0], nombre: 'Arsénico' }];
    c.filtroAnalisis = ' arsenico ';
    expect(c.catalogoFiltrado.length).toBe(1);
  });

  it('copia método y límite desde la fórmula elegida sin permitir alterar el precio', () => {
    const c=TestBed.createComponent(CotizacionComponent).componentInstance;
    cotizacionesApi.crearDesdeSolicitud.and.returnValue(of(borrador));
    c.ngOnInit();c.formulario.controls.solicitudId.setValue('sol-1');c.crearBorrador();
    c.formulasPorAnalisis['analisis-1']=[{id:'formula-2',analisisId:'analisis-1',nombre:'Variante documentada',
      numeroVersion:2,metodoNorma:'Método oficial sintético',limiteCuantificacion:'0,1 mg/L',unidadResultado:'mg/L',soloCotizacion:false}];
    c.seleccionarFormula(0,'formula-2');
    expect(c.lineas.at(0).get('metodoNorma')?.value).toBe('Método oficial sintético');
    expect(c.lineas.at(0).get('limiteCuantificacion')?.value).toBe('0,1 mg/L');
    expect(c.lineas.at(0).get('precioUnitario')?.value).toBe(10);
    expect(c.formulario.dirty).toBeTrue();
  });

  it('bloquea emisión sin fórmula y no usa vista previa para emitir', () => {
    const c=TestBed.createComponent(CotizacionComponent).componentInstance;
    cotizacionesApi.crearDesdeSolicitud.and.returnValue(of(borrador));
    c.ngOnInit();c.formulario.controls.solicitudId.setValue('sol-1');c.crearBorrador();
    c.lineas.at(0).get('formulaVersionId')?.setValue('');
    c.emitir();
    expect(cotizacionesApi.emitir).not.toHaveBeenCalled();
    expect(c.editorAbierto).toBeTrue();
    expect(c.error).toContain('fórmula');
  });

  it('consulta la versión congelada y permite leer su ficha sin cambiar cantidades ni precios', () => {
    const c = TestBed.createComponent(CotizacionComponent).componentInstance;
    cotizacionesApi.crearDesdeSolicitud.and.returnValue(of(borrador));
    cotizacionesApi.formulas.and.returnValue(of([{
      id: 'formula-1', analisisId: 'analisis-1', nombre: 'Variante detallada', numeroVersion: 4,
      metodoNorma: 'Método completo', limiteCuantificacion: '0,01 mg/L', unidadResultado: 'mg/L',
      soloCotizacion: false, tipoConfiguracion: 'formula', expresion: 'masa / volumen', activa: true,
    }]));
    c.ngOnInit(); c.formulario.controls.solicitudId.setValue('sol-1'); c.crearBorrador();
    expect(cotizacionesApi.formulas).toHaveBeenCalledWith('analisis-1', 'formula-1');
    expect(c.formulaSeleccionada(0)?.expresion).toBe('masa / volumen');
    expect(c.formulario.dirty).toBeFalse();
    expect(c.lineas.at(0).get('precioUnitario')?.value).toBe(10);
    expect(cotizacionesApi.actualizar).not.toHaveBeenCalled();
    expect(cotizacionesApi.emitir).not.toHaveBeenCalled();
  });

  it('no elige variantes históricas o sin método y limpia la elección al volver al marcador vacío', () => {
    const c = TestBed.createComponent(CotizacionComponent).componentInstance;
    cotizacionesApi.crearDesdeSolicitud.and.returnValue(of(borrador));
    c.ngOnInit(); c.formulario.controls.solicitudId.setValue('sol-1'); c.crearBorrador();
    c.formulasPorAnalisis['analisis-1'].push({
      id: 'historica', analisisId: 'analisis-1', nombre: 'Histórica', numeroVersion: 1,
      metodoNorma: 'Método anterior', unidadResultado: '%', soloCotizacion: false, activa: false,
    });
    c.seleccionarFormula(0, 'historica');
    expect(c.lineas.at(0).get('formulaVersionId')?.value).toBe('formula-1');
    c.seleccionarFormula(0, '');
    expect(c.lineas.at(0).get('formulaVersionId')?.value).toBe('');
    expect(c.lineas.at(0).get('metodoNorma')?.value).toBe('');
    expect(c.lineas.at(0).get('precioUnitario')?.value).toBe(10);
    expect(c.formulario.dirty).toBeTrue();
  });

  it('abre el PDF en diálogo y revoca su URL sin emitir ni cambiar la cotización', () => {
    const c=TestBed.createComponent(CotizacionComponent).componentInstance;
    cotizacionesApi.crearDesdeSolicitud.and.returnValue(of(borrador));
    cotizacionesApi.vistaPrevia.and.returnValue(of(new Blob(['%PDF'],{type:'application/pdf'})));
    spyOn(URL,'createObjectURL').and.returnValue('blob:pdf-sintetico');
    const revocar=spyOn(URL,'revokeObjectURL');
    c.ngOnInit();c.formulario.controls.solicitudId.setValue('sol-1');c.crearBorrador();
    c.abrirVistaPrevia();
    expect(c.vistaPdf).toBeDefined();
    expect(cotizacionesApi.emitir).not.toHaveBeenCalled();
    expect(c.cotizacion?.estado).toBe('borrador');
    c.cerrarVistaPrevia();
    expect(revocar).toHaveBeenCalledWith('blob:pdf-sintetico');
  });

  it('carga el catálogo de la solicitud y aplica el borrador autoritativo del servidor', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    componente.ngOnInit();
    componente.formulario.controls.solicitudId.setValue('sol-1');
    componente.cambiarSolicitud();
    cotizacionesApi.crearDesdeSolicitud.and.returnValue(of(borrador));

    componente.crearBorrador();

    expect(solicitudesApi.analisisDisponibles).toHaveBeenCalled();
    expect(cotizacionesApi.crearDesdeSolicitud).toHaveBeenCalledWith('sol-1');
    expect(componente.cotizacion).toEqual(borrador);
    expect(componente.lineas.at(0).get('precioUnitario')?.value).toBe(10);
    expect(componente.formulario.pristine).toBeTrue();
  });

  it('guarda análisis, fórmula y cantidad sin aceptar precios del cliente', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    componente.ngOnInit();
    cotizacionesApi.crearDesdeSolicitud.and.returnValue(of(borrador));
    componente.formulario.controls.solicitudId.setValue('sol-1');
    componente.crearBorrador();
    componente.lineas.at(0).get('cantidad')?.setValue(3);
    const actualizado = {
      ...borrador,
      lineas: [{ ...borrador.lineas[0], cantidad: 3, subtotal: 30 }],
      subtotal: 30,
      total: 30,
      version: 4,
    };
    cotizacionesApi.actualizar.and.returnValue(of(actualizado));

    componente.guardar();

    expect(cotizacionesApi.actualizar).toHaveBeenCalledWith('cot-1', 3, {
      lineas: [{ analisisId: 'analisis-1', cantidad: 3, formulaVersionId:'formula-1' }],
      descuento: 0,
      porcentajeImpuesto: 0,
      vigenteHasta: undefined,
      observaciones: undefined,
    });
    expect(componente.cotizacion?.version).toBe(4);
  });

  it('calcula la vista previa con la misma secuencia decimal de T-015', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    componente.ngOnInit();
    cotizacionesApi.crearDesdeSolicitud.and.returnValue(of(borrador));
    componente.formulario.controls.solicitudId.setValue('sol-1');
    componente.crearBorrador();
    componente.formulario.controls.descuento.setValue(2);
    componente.formulario.controls.porcentajeImpuesto.setValue(10);

    expect(componente.subtotalEstimado).toBe(20);
    expect(componente.descuentoEstimado).toBe(2);
    expect(componente.impuestoEstimado).toBe(1.8);
    expect(componente.totalEstimado).toBe(19.8);
  });

  it('aplica descuento general porcentual y envía el monto calculado', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    componente.ngOnInit();
    cotizacionesApi.crearDesdeSolicitud.and.returnValue(of(borrador));
    componente.formulario.controls.solicitudId.setValue('sol-1');
    componente.crearBorrador();
    componente.modoDescuento = 'porcentaje';
    componente.formulario.controls.descuento.setValue(25);
    expect(componente.descuentoEstimado).toBe(5);
    expect(componente.totalEstimado).toBe(15);
    cotizacionesApi.actualizar.and.returnValue(of({ ...borrador, descuento: 5, total: 15, version: 4 }));
    componente.guardar();
    expect(cotizacionesApi.actualizar).toHaveBeenCalledWith('cot-1', 3, jasmine.objectContaining({ descuento: 5 }));
  });

  it('emite con versión e idempotencia y deja la cotización en solo lectura', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    componente.ngOnInit();
    cotizacionesApi.crearDesdeSolicitud.and.returnValue(of(borrador));
    componente.formulario.controls.solicitudId.setValue('sol-1');
    componente.crearBorrador();
    cotizacionesApi.emitir.and.returnValue(of({
      ...borrador,
      estado: 'emitida',
      emitidaEn: '2026-10-14T12:00:00Z',
      emitidaPor: 'usuario-1',
      version: 4,
    }));

    componente.emitir();

    expect(cotizacionesApi.emitir).toHaveBeenCalledWith(
      'cot-1',
      3,
      jasmine.stringMatching(/^[0-9a-f-]{36}$/),
    );
    expect(componente.esSoloLectura).toBeTrue();
  });

  it('marca la versión de origen como reemplazada solamente cuando se emite Vn+1', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    const origen = {
      ...borrador,
      estado: 'emitida',
      emitidaEn: '2026-10-14T12:00:00Z',
      version: 4,
    } as CotizacionRespuesta;
    const nueva = {
      ...borrador,
      id: 'cot-2',
      numeroVersion: 2,
      cotizacionOrigenId: 'cot-1',
      motivoVersion: 'Cambio solicitado',
      version: 1,
    } as CotizacionRespuesta;
    componente.historial = [nueva, origen];
    componente.seleccionarVersion(nueva);
    cotizacionesApi.emitir.and.returnValue(of({
      ...nueva,
      estado: 'emitida',
      emitidaEn: '2026-10-15T12:00:00Z',
      version: 2,
    }));

    componente.emitir();

    expect(componente.historial.find((version) => version.id === 'cot-1')?.estado)
      .toBe('reemplazada');
    expect(componente.historial.find((version) => version.id === 'cot-2')?.estado)
      .toBe('emitida');
  });

  it('recupera una cotización emitida al volver a entrar al módulo', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    const cotizada = { ...solicitudCompleta, estado: 'COTIZADA' };
    solicitudesApi.listar.and.returnValue(of({ items: [cotizada], pagina: 1, tamano: 100, total: 1 }));
    const emitida = {
      ...borrador,
      estado: 'emitida',
      numeroVersion: 2,
      emitidaEn: '2026-10-15T00:00:00Z',
      version: 4,
    } as CotizacionRespuesta;
    cotizacionesApi.listarPorNumeroOrden.and.returnValue(of([
      emitida,
      { ...borrador, estado: 'reemplazada', motivoVersion: 'Versión inicial sustituida' },
    ]));
    componente.ngOnInit();
    componente.solicitudes = [cotizada];
    componente.formulario.controls.solicitudId.setValue('sol-1');

    componente.crearBorrador();

    expect(cotizacionesApi.listarPorNumeroOrden).toHaveBeenCalledWith('2026-00001');
    expect(cotizacionesApi.crearDesdeSolicitud).not.toHaveBeenCalled();
    expect(componente.cotizacion?.estado).toBe('emitida');
    expect(componente.cotizacion?.numeroVersion).toBe(2);
    expect(componente.historial.map((version) => version.numeroVersion)).toEqual([2, 1]);
    expect(componente.esSoloLectura).toBeTrue();
  });

  it('crea Vn+1 desde una emitida y conserva la anterior vigente hasta emitir Vn+1', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    const emitida = {
      ...borrador,
      estado: 'emitida',
      emitidaEn: '2026-10-15T00:00:00Z',
      version: 4,
    } as CotizacionRespuesta;
    const nueva = {
      ...borrador,
      id: 'cot-2',
      numeroVersion: 2,
      cotizacionOrigenId: 'cot-1',
      motivoVersion: 'Agregar un análisis solicitado',
      version: 1,
    } as CotizacionRespuesta;
    solicitudesApi.listar.and.returnValue(of({
      items: [{ ...solicitudCompleta, estado: 'COTIZADA' }],
      pagina: 1,
      tamano: 100,
      total: 1,
    }));
    cotizacionesApi.listarPorNumeroOrden.and.returnValue(of([emitida]));
    cotizacionesApi.crearNuevaVersion.and.returnValue(of(nueva));
    componente.ngOnInit();
    componente.solicitudes = [{ ...solicitudCompleta, estado: 'COTIZADA' }];
    componente.formulario.controls.solicitudId.setValue('sol-1');
    componente.crearBorrador();
    componente.motivoNuevaVersion = '  Agregar un análisis solicitado  ';

    componente.crearNuevaVersion();

    expect(cotizacionesApi.crearNuevaVersion).toHaveBeenCalledWith(
      'cot-1',
      4,
      'Agregar un análisis solicitado',
      jasmine.stringMatching(/^[0-9a-f-]{36}$/),
    );
    expect(componente.cotizacion?.id).toBe('cot-2');
    expect(componente.esBorrador).toBeTrue();
    expect(componente.historial.map((version) => version.numeroVersion)).toEqual([2, 1]);
    expect(componente.historial.find((version) => version.id === 'cot-1')?.estado)
      .toBe('emitida');
    expect(componente.motivoNuevaVersion).toBe('');
  });

  it('no crea una nueva versión sin motivo', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    const emitida = { ...borrador, estado: 'emitida', version: 4 } as CotizacionRespuesta;
    solicitudesApi.listar.and.returnValue(of({
      items: [{ ...solicitudCompleta, estado: 'COTIZADA' }],
      pagina: 1,
      tamano: 100,
      total: 1,
    }));
    cotizacionesApi.listarPorNumeroOrden.and.returnValue(of([emitida]));
    componente.ngOnInit();
    componente.solicitudes = [{ ...solicitudCompleta, estado: 'COTIZADA' }];
    componente.formulario.controls.solicitudId.setValue('sol-1');
    componente.crearBorrador();
    componente.motivoNuevaVersion = '   ';

    componente.crearNuevaVersion();

    expect(cotizacionesApi.crearNuevaVersion).not.toHaveBeenCalled();
    expect(componente.error).toContain('motivo');
  });

  it('abre una versión reemplazada solo para consulta', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    componente.seleccionarVersion({
      ...borrador,
      estado: 'reemplazada',
      motivoVersion: 'Cambio solicitado',
    });

    expect(componente.esSoloLectura).toBeTrue();
    expect(componente.esBorrador).toBeFalse();
    expect(componente.aviso).toContain('solo lectura');
  });

  it('descarga el PDF de una versión emitida', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    componente.seleccionarVersion({
      ...borrador,
      estado: 'emitida',
      documentoId: 'documento-1',
    });
    cotizacionesApi.descargarDocumento.and.returnValue(of(
      new Blob(['%PDF-1.7'], { type: 'application/pdf' }),
    ));
    spyOn(URL, 'createObjectURL').and.returnValue('blob:cotizacion');
    spyOn(URL, 'revokeObjectURL');
    spyOn(HTMLAnchorElement.prototype, 'click');

    componente.descargarPdf();

    expect(cotizacionesApi.descargarDocumento).toHaveBeenCalledWith('cot-1');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:cotizacion');
    expect(componente.aviso).toContain('descargado');
  });

  it('explica el bloqueo cuando falla la integridad del PDF', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    componente.seleccionarVersion({
      ...borrador,
      estado: 'emitida',
      documentoId: 'documento-1',
    });
    cotizacionesApi.descargarDocumento.and.returnValue(throwError(() => ({ status: 409 })));

    componente.descargarPdf();

    expect(componente.error).toContain('integridad');
    expect(componente.descargandoDocumento).toBeFalse();
  });
  it('muestra una tabla y genera el borrador solo al pulsar la acción de una fila', async () => {
    const fixture = TestBed.createComponent(CotizacionComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.request-table table')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('select[formControlName="solicitudId"]')).toBeNull();
    expect(cotizacionesApi.crearDesdeSolicitud).not.toHaveBeenCalled();
    cotizacionesApi.crearDesdeSolicitud.and.returnValue(of(borrador));
    fixture.nativeElement.querySelector('.generate-quote').click();
    fixture.detectChanges();
    expect(cotizacionesApi.crearDesdeSolicitud).toHaveBeenCalledOnceWith('sol-1');
    expect(fixture.componentInstance.cotizacion?.id).toBe('cot-1');
    expect(fixture.nativeElement.querySelector('.request-table')).toBeNull();
  });

  it('consulta páginas de veinte conservando solo los filtros aplicados', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    solicitudesApi.listar.and.returnValue(of({ items: [solicitudCompleta], pagina: 1, tamano: 20, total: 45 }));
    componente.ngOnInit();
    componente.filtrosSolicitudes.setValue({ cliente: 'Laboratorio', identificacion: '0991234567001', numeroOrden: '2026-' });
    componente.buscarSolicitudes();
    componente.filtrosSolicitudes.controls.cliente.setValue('Cambio sin buscar');
    componente.cambiarPaginaSolicitudes(2);
    expect(solicitudesApi.listar).toHaveBeenCalledWith(2, 20, '', 'pendientesCotizacion', {
      cliente: 'Laboratorio', identificacion: '0991234567001', numeroOrden: '2026-',
    });
    expect(componente.inicioSolicitudes).toBe(21);
    expect(componente.finSolicitudes).toBe(40);
    expect(componente.totalPaginasSolicitudes).toBe(3);
    componente.buscarSolicitudes();
    expect(componente.paginaSolicitudes).toBe(1);
    componente.limpiarFiltrosSolicitudes();
    expect(solicitudesApi.listar).toHaveBeenCalledWith(1, 20, '', 'pendientesCotizacion', {});
  });

  it('distingue un fallo de carga de una lista sin pendientes y permite reintentar', async () => {
    const fixture = TestBed.createComponent(CotizacionComponent);
    solicitudesApi.listar.and.returnValue(throwError(() => ({ status: 503 })));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.request-error')).not.toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('No hay solicitudes pendientes');
    solicitudesApi.listar.and.returnValue(of({ items: [], pagina: 1, tamano: 20, total: 0 }));
    fixture.componentInstance.reintentarSolicitudes();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.request-error')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No hay solicitudes pendientes de cotización');
  });

  it('cancela búsquedas antiguas para que no reemplacen el filtro actual', () => {
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    const anterior = new Subject<{ items: SolicitudRespuesta[]; pagina: number; tamano: number; total: number }>();
    solicitudesApi.listar.and.returnValues(anterior, of({ items: [], pagina: 1, tamano: 20, total: 0 }));
    componente.ngOnInit();
    componente.filtrosSolicitudes.controls.cliente.setValue('Otro');
    componente.buscarSolicitudes();
    expect(anterior.observed).toBeFalse();
    anterior.next({ items: [solicitudCompleta], pagina: 1, tamano: 20, total: 1 });
    expect(componente.solicitudes).toEqual([]);
    expect(componente.cargandoSolicitudes).toBeFalse();
  });

  it('abre la cotización de seguimiento sin añadirla a las solicitudes pendientes', () => {
    TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: { queryParamMap: convertToParamMap({ numeroOrden: '2026-00001' }) } } });
    solicitudesApi.listar.and.returnValues(
      of({ items: [], pagina: 1, tamano: 20, total: 0 }),
      of({ items: [{ ...solicitudCompleta, estado: 'COTIZADA' }], pagina: 1, tamano: 20, total: 1 }),
    );
    cotizacionesApi.listarPorNumeroOrden.and.returnValue(of([{ ...borrador, estado: 'emitida' }]));
    const componente = TestBed.createComponent(CotizacionComponent).componentInstance;
    componente.ngOnInit();
    expect(componente.solicitudes).toEqual([]);
    expect(componente.totalSolicitudes).toBe(0);
    expect(componente.solicitudSeleccionada?.id).toBe('sol-1');
    expect(componente.cotizacion?.id).toBe('cot-1');
    expect(componente.esSoloLectura).toBeTrue();
    expect(cotizacionesApi.crearDesdeSolicitud).not.toHaveBeenCalled();
  });

});
