import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { InformeHistoricoResumen, InformesService } from '../../core/services/informes.service';
import { InformesComponent } from './informes.component';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import { provideRouter } from '@angular/router';

describe('InformesComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({providers:[provideHttpClient(), provideHttpClientTesting(), provideRouter([])]}));
  it('permite Otro nutriente sin serializar la opción técnica y conserva su nombre y unidad al guardar', () => {
    const api = jasmine.createSpyObj<InformesService>('InformesService', ['guardarComplementos', 'listarPendientes']);
    api.guardarComplementos.and.returnValue(of({ datos: {} as never, snapshotSha256: 'nueva' }));
    api.listarPendientes.and.returnValue(of({ items: [], pagina: 1, haySiguiente: false }));
    TestBed.configureTestingModule({ imports: [InformesComponent], providers: [provideHttpClient(), provideHttpClientTesting(),
      provideZonelessChangeDetection(), { provide: InformesService, useValue: api },
      { provide: AuthService, useValue: { tienePermiso: () => false } },
    ] });
    const c = TestBed.createComponent(InformesComponent).componentInstance;
    c.agregarAnexo();
    c.agregarFilaNutricional(0);
    c.seleccionarNutriente(0, 0, '__otro__');
    const fila = c.complementos.anexos[0].nutricional!.filas[0];
    expect(c.esNutrientePersonalizado(fila)).toBeTrue();
    expect(fila.etiqueta).toBe('');
    expect(fila.unidad).toBe('');
    fila.etiqueta = 'Vitamina C';
    fila.unidad = 'mg';
    fila.valor = '15';
    fila.porcentaje = '20';
    c.complementos.anexos[0].notas = 'Anotación histórica conservada';
    c.editandoInformeId = 'informe';
    c.guardarComplementos();
    const guardada = api.guardarComplementos.calls.mostRecent().args[1].anexos[0].nutricional!.filas[0];
    expect(guardada).toEqual({ etiqueta: 'Vitamina C', unidad: 'mg', valor: '15', porcentaje: '20' });
    expect(JSON.stringify(guardada)).not.toContain('__otro__');
    expect(api.guardarComplementos.calls.mostRecent().args[1].anexos[0].notas).toBe('Anotación histórica conservada');
    c.seleccionarNutriente(0, 0, 'Sodio');
    expect(c.esNutrientePersonalizado(fila)).toBeFalse();
    expect(fila.unidad).toBe('mg');
    expect(fila.valor).toBe('15');
  });

  it('abre un solo editor por secciones, conserva datos largos y guarda con la huella de origen', async () => {
    const api = jasmine.createSpyObj<InformesService>('InformesService', ['listarPendientes', 'obtenerDatos', 'guardarComplementos']);
    const primero = { ordenTrabajoId: 'ot-1', informeId: 'i-1', numeroOrden: 'SINTETICO-1',
      clienteNombre: 'Cliente', clienteEmail: '', cantidadAnalisis: 1, numeroVersion: 1, estado: 'EnRevision' as const };
    api.listarPendientes.and.returnValue(of({ items: [primero, { ...primero, informeId: 'i-2',
      ordenTrabajoId: 'ot-2', numeroOrden: 'SINTETICO-2' }], pagina: 1, haySiguiente: false }));
    const direccion = 'Dirección de prueba extensa que debe poder leerse completa sin quedar recortada.';
    api.obtenerDatos.and.returnValue(of({
      snapshotSha256: 'snapshot',
      origen: { solicitudId: 'sol', sha256: 'origen', cantidadMuestras: 1, puedeSincronizar: true },
      datos: { cliente: 'Cliente sintético', direccionCliente: direccion, muestra: 'Alimento',
        fechaElaboracion: '09/2026', condicionRecepcion: 'Dato histórico preservado',
        temperaturaRecepcion: 'Ambiente', organolepticos: [], anexos: [{
          titulo: 'Información nutricional', subtitulo: '', notas: 'Anotación histórica conservada', datos: [], nutricional: {
            tamanioPorcion: '100 g', porcionesPorEnvase: '1', energiaUnidad: 'Calorías', energiaKj: '0',
            energiaValor: '0', energiaGrasaUnidad: 'Calorías', energiaGrasaKj: '0', energiaGrasaValor: '0',
            comentarios: '', filas: [{ etiqueta: 'Vitamina C', valor: '15', unidad: 'mg', porcentaje: '20' }],
          },
        }] } as never,
    }));
    TestBed.configureTestingModule({ imports: [InformesComponent], providers: [provideHttpClient(), provideHttpClientTesting(),
      provideZonelessChangeDetection(), { provide: InformesService, useValue: api },
      { provide: AuthService, useValue: { tienePermiso: () => false } },
    ] });
    const fixture = TestBed.createComponent(InformesComponent);
    fixture.detectChanges();
    await fixture.componentInstance.editarComplementos(primero);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('.report-card').length).toBe(1);
    expect(fixture.nativeElement.querySelector('.module-tabs')).toBeNull();
    expect(fixture.nativeElement.querySelector('#seccion-muestra').textContent).toBe('Datos de la muestra');
    expect(fixture.nativeElement.querySelector('#seccion-muestra').closest('section')
      .querySelector('[name="fechaHoraTomaMuestra"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('textarea[name="direccionCliente"]').value).toBe(direccion);
    expect(fixture.nativeElement.querySelectorAll('.report-texts > label').length).toBe(5);
    expect(fixture.componentInstance.complementos.datosDescriptivos.fechaElaboracion).toBe('09/2026');
    expect(fixture.componentInstance.complementos.sincronizarOrigen).toBeTrue();
    expect(fixture.componentInstance.complementos.origenSha256).toBe('origen');
    expect(fixture.nativeElement.textContent).toContain('17 datos del formato');
    expect(fixture.nativeElement.querySelector('[name="condicionRecepcion"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Observaciones verificadas');
    expect(fixture.nativeElement.querySelector('app-temperatura-recepcion select').value).toBe('Ambiente');
    expect(fixture.componentInstance.complementos.condicionRecepcion).toBe('Dato histórico preservado');
    expect(fixture.nativeElement.querySelector('.nutrient-identity select').value).toBe('__otro__');
    expect(fixture.nativeElement.querySelector('.custom-nutrient-fields textarea').value).toBe('Vitamina C');
    expect(fixture.nativeElement.querySelector('.custom-nutrient-fields input').value).toBe('mg');
    expect(fixture.nativeElement.querySelector('[name="anexo-notas-0"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Notas del anexo');
    expect(fixture.componentInstance.complementos.anexos[0].notas).toBe('Anotación histórica conservada');
    await fixture.componentInstance.cerrarEditor();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('.report-card').length).toBe(2);
  });

  it('no descarta el editor al cancelar el cierre o cambio de pestaña', async () => {
    const confirmar = jasmine.createSpy().and.resolveTo(false);
    TestBed.configureTestingModule({ imports: [InformesComponent], providers: [provideHttpClient(), provideHttpClientTesting(),
      provideZonelessChangeDetection(),
      { provide: InformesService, useValue: {} },
      { provide: AuthService, useValue: { tienePermiso: () => false } },
      { provide: ConfirmacionService, useValue: { confirmar } },
    ] });
    const c = TestBed.createComponent(InformesComponent).componentInstance;
    c.editandoInformeId = 'informe';
    c.complementos.contenidoEncontrado = 'Cambio sin guardar';
    await c.cambiarVista('finales');
    expect(c.editandoInformeId).toBe('informe');
    expect(c.vista).toBe('pendientes');
    expect(c.complementos.contenidoEncontrado).toBe('Cambio sin guardar');
  });

  it('enumera faltantes finales sin exigir fechas desconocidas ni contenido declarado', () => {
    TestBed.configureTestingModule({ imports: [InformesComponent], providers: [provideHttpClient(), provideHttpClientTesting(),
      provideZonelessChangeDetection(),
      { provide: InformesService, useValue: {} },
      { provide: AuthService, useValue: { tienePermiso: () => false } },
    ] });
    const c = TestBed.createComponent(InformesComponent).componentInstance;
    expect(c.faltantesDatosFinales).toContain('FECHA DE RECEPCIÓN');
    expect(c.faltantesDatosFinales).toContain('PERÍODO DE REALIZACIÓN DE ENSAYO');
    expect(c.faltantesDatosFinales).not.toContain('FECHA DE VENCIMIENTO');
    expect(c.faltantesDatosFinales).not.toContain('CONTENIDO DECLARADO');
  });
  const historico: InformeHistoricoResumen = {
    id: 'historico-1', numeroOriginal: 'HIST-001', fechaEmisionOriginal: '2026-01-01',
    muestra: 'Muestra de prueba', clienteId: 'cliente-1', clienteNombre: 'Cliente de prueba',
    clienteEmail: 'cliente@example.com',
    identificacionSimulada: true, datosVerificados: true, pdfSha256: 'abc',
  };

  it('retira la verificación al editar un resultado histórico', async () => {
    const api = jasmine.createSpyObj<InformesService>('InformesService', [
      'listarPendientes', 'listarFinales', 'listarClientesHistoricos', 'obtenerHistorico',
      'listarRevisionesHistoricas', 'guardarTranscripcionHistorica',
    ]);
    api.listarPendientes.and.returnValue(of({ items: [], pagina: 1, haySiguiente: false }));
    api.listarFinales.and.returnValue(of({ items: [{ informe: null, historico }], pagina: 1, total: 1 }));
    api.listarClientesHistoricos.and.returnValue(of([]));
    api.obtenerHistorico.and.returnValue(of({
      id: historico.id, numeroOriginal: historico.numeroOriginal,
      fechaEmisionOriginal: historico.fechaEmisionOriginal, muestra: historico.muestra,
      clienteId: historico.clienteId, datosVerificados: true, pdfSha256: historico.pdfSha256,
      datosTranscritosJson: JSON.stringify({ observaciones: '', resultados: [
        { parametro: 'pH', valor: '7', unidad: '', metodo: '', referencia: '' },
      ] }),
    }));
    api.listarRevisionesHistoricas.and.returnValue(of([]));
    const auth = { tienePermiso: (permiso: string) => permiso === 'DOCUMENTOS_REFERENCIA_GESTIONAR' };
    await TestBed.configureTestingModule({
      imports: [InformesComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideZonelessChangeDetection(),
        { provide: InformesService, useValue: api }, { provide: AuthService, useValue: auth }],
    }).compileComponents();

    const fixture = TestBed.createComponent(InformesComponent);
    fixture.componentInstance.vista = 'finales';
    fixture.detectChanges();
    const contenido = fixture.nativeElement.textContent as string;
    expect(contenido).toContain('Todos los informes finales');
    expect(contenido).not.toContain('Registrar cliente del informe');
    expect(contenido).not.toContain('Importar PDF original');
    fixture.componentInstance.editarHistorico(historico);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.transcripcionVerificada).toBeTrue();

    const valor = fixture.nativeElement.querySelector('.historical-result label:nth-child(2) input') as HTMLInputElement;
    valor.value = '8';
    valor.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.transcripcionVerificada).toBeFalse();
    expect(fixture.nativeElement.querySelector('input[name="transcripcionVerificada"]').checked).toBeFalse();
    expect(api.guardarTranscripcionHistorica).not.toHaveBeenCalled();
  });
  it('muestra ambos totales al entrar y mantiene el listado de finales bajo demanda', async () => {
    const api = jasmine.createSpyObj<InformesService>('InformesService', ['listarPendientes', 'listarFinales']);
    api.listarPendientes.and.returnValue(of({ items: [], pagina: 1, haySiguiente: false }));
    api.listarFinales.and.returnValue(of({ items: [], pagina: 1, total: 0 }));
    await TestBed.configureTestingModule({ imports: [InformesComponent], providers: [
      provideHttpClient(), provideHttpClientTesting(), provideZonelessChangeDetection(),
      { provide: InformesService, useValue: api },
      { provide: AuthService, useValue: { tienePermiso: () => false } },
    ] }).compileComponents();
    const fixture = TestBed.createComponent(InformesComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/v1/informes/conteos').flush({ pendientes: 0, finales: 37 });
    fixture.detectChanges();
    const conteos = () => Array.from(
      fixture.nativeElement.querySelectorAll('.module-tabs .bandeja-count') as NodeListOf<HTMLElement>,
      elemento => elemento.textContent?.trim(),
    );
    expect(conteos()).toEqual(['0', '37']);
    expect(api.listarFinales).not.toHaveBeenCalled();

    await fixture.componentInstance.cambiarVista('finales');
    fixture.detectChanges();
    expect(api.listarFinales).toHaveBeenCalledTimes(1);
    expect(conteos()).toEqual(['0', '37']);
    http.verify();
  });

  it('muestra las observaciones del cliente en la bandeja interna de corrección', async () => {
    const api = jasmine.createSpyObj<InformesService>('InformesService', ['listarPendientes', 'listarFinales']);
    api.listarFinales.and.returnValue(of({ items: [], pagina: 1, total: 0 }));
    api.listarPendientes.and.returnValue(of({ items: [{ ordenTrabajoId: 'ot-1', informeId: 'i-1', numeroOrden: 'OT-PRUEBA', clienteNombre: 'Cliente prueba', clienteEmail: '', cantidadAnalisis: 12, estado: 'ObservacionesPendientes', observacionRevision: 'Observación del cliente: Corregir descripción de la muestra' }], pagina: 1, haySiguiente: false }));
    await TestBed.configureTestingModule({ imports: [InformesComponent], providers: [provideHttpClient(), provideHttpClientTesting(), provideZonelessChangeDetection(), { provide: InformesService, useValue: api }, { provide: AuthService, useValue: { tienePermiso: (permiso: string) => permiso === 'INFORME_REVISAR' } }] }).compileComponents();
    const fixture = TestBed.createComponent(InformesComponent); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Observaciones para corregir');
    expect(fixture.nativeElement.textContent).toContain('Corregir descripción de la muestra');
  });
  it('permite preparar el borrador y oculta el formulario de anulación antes de emitir', async () => {
    const api = jasmine.createSpyObj<InformesService>('InformesService', ['listarPendientes']);
    api.listarPendientes.and.returnValue(of({ items: [{
      ordenTrabajoId: 'ot-1', numeroOrden: 'OT-PRUEBA', clienteNombre: 'Cliente prueba',
      clienteEmail: '', cantidadAnalisis: 12,
    }], pagina: 1, haySiguiente: false }));
    await TestBed.configureTestingModule({ imports: [InformesComponent], providers: [provideHttpClient(), provideHttpClientTesting(),
      provideZonelessChangeDetection(), { provide: InformesService, useValue: api },
      { provide: AuthService, useValue: { tienePermiso: () => false } },
    ] }).compileComponents();
    const fixture = TestBed.createComponent(InformesComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.reason-form')).toBeNull();
    const preparar = fixture.nativeElement.querySelector('.report-card .actions button') as HTMLButtonElement;
    expect(preparar.textContent).toContain('Preparar vista previa');
    expect(preparar.disabled).toBeFalse();
  });

  it('actualiza el formato al abrir el PDF sin mostrar un botón manual', async () => {
    const api = jasmine.createSpyObj<InformesService>('InformesService', [
      'listarPendientes', 'listarFinales', 'asegurarFormatoFinal',
    ]);
    const informe = {
      ordenTrabajoId: 'ot-1', informeId: 'inf-1', numeroOrden: '2026-00001',
      clienteNombre: 'Cliente prueba', clienteEmail: 'cliente@example.com', cantidadAnalisis: 7,
      numeroVersion: 1, estado: 'Emitido' as const, documentoFinalId: 'doc-1',
    };
    api.listarPendientes.and.returnValue(of({ items: [], pagina: 1, haySiguiente: false }));
    api.listarFinales.and.returnValue(of({
      items: [{ informe, historico: null }], pagina: 1, total: 1,
    }));
    api.asegurarFormatoFinal.and.returnValue(of({
      id: 'inf-2', ordenTrabajoId: 'ot-1', numeroVersion: 2,
      estado: 'Emitido', documentoFinalId: 'doc-2',
    }));
    const auth = { tienePermiso: (permiso: string) => permiso === 'INFORME_AUTORIZAR' };
    await TestBed.configureTestingModule({ imports: [InformesComponent], providers: [provideHttpClient(), provideHttpClientTesting(),
      provideZonelessChangeDetection(), { provide: InformesService, useValue: api },
      { provide: AuthService, useValue: auth },
    ] }).compileComponents();
    const fixture = TestBed.createComponent(InformesComponent);
    fixture.componentInstance.vista = 'finales';
    const descargar = spyOn(fixture.componentInstance, 'descargar');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Actualizar formato PDF');
    fixture.componentInstance.abrirInformeFinal({
      id: informe.informeId, informe, origen: 'AssayLab', codigo: informe.numeroOrden,
      clienteNombre: informe.clienteNombre, clienteEmail: informe.clienteEmail,
      muestra: '7 análisis', fecha: '',
    });

    expect(api.asegurarFormatoFinal).toHaveBeenCalledOnceWith('inf-1', jasmine.any(String));
    expect(descargar).toHaveBeenCalledWith(jasmine.objectContaining({
      informeId: 'inf-2', documentoFinalId: 'doc-2', numeroVersion: 2,
    }));
  });

  it('emite sin imágenes desde la bandeja, aunque todavía no se haya preparado ni compartido un borrador', async () => {
    const api = jasmine.createSpyObj<InformesService>('InformesService', [
      'listarPendientes', 'obtenerFirmaActiva', 'obtenerSelloActivo', 'obtenerFirmaImagen', 'obtenerSelloImagen',
      'crearVistaPrevia', 'emitirFinal', 'enviarVistaPrevia', 'listarFirmas', 'listarSellos', 'imagenCredencial',
    ]);
    const orden = { ordenTrabajoId: 'ot-1', numeroOrden: 'OT-PRUEBA', clienteNombre: 'Cliente prueba',
      clienteEmail: '', cantidadAnalisis: 12 };
    const base = { id: 'i-1', ordenTrabajoId: orden.ordenTrabajoId, numeroVersion: 1 };
    api.listarPendientes.and.returnValue(of({ items: [orden], pagina: 1, haySiguiente: false }));
    api.obtenerFirmaActiva.and.returnValue(of());
    api.obtenerSelloActivo.and.returnValue(of());
    api.listarFirmas.and.returnValue(of([]));
    api.listarSellos.and.returnValue(of([]));
    api.crearVistaPrevia.and.returnValue(of({ ...base, estado: 'EnRevision' }));
    api.emitirFinal.and.returnValue(of({ ...base, estado: 'Emitido' }));
    await TestBed.configureTestingModule({ imports: [InformesComponent], providers: [provideHttpClient(), provideHttpClientTesting(),
      provideZonelessChangeDetection(), { provide: InformesService, useValue: api },
      { provide: AuthService, useValue: { tienePermiso: () => true } },
    ] }).compileComponents();
    const fixture = TestBed.createComponent(InformesComponent);
    fixture.detectChanges();
    const emitir = Array.from(fixture.nativeElement.querySelectorAll('.report-card .actions button') as NodeListOf<HTMLButtonElement>)
      .find(boton => boton.textContent?.includes('Emitir informe final'))!;
    emitir.click();
    await fixture.whenStable();
    const sinImagenes = fixture.nativeElement.querySelector('.emission-panel input[type="radio"]') as HTMLInputElement;
    sinImagenes.click();
    await fixture.whenStable();
    const confirmar = fixture.nativeElement.querySelector('.emission-panel button[type="submit"]') as HTMLButtonElement;
    confirmar.click();

    expect(api.crearVistaPrevia).toHaveBeenCalledOnceWith(orden.ordenTrabajoId);
    expect(api.emitirFinal).toHaveBeenCalledOnceWith(base.id, false, jasmine.any(String));
    expect(api.enviarVistaPrevia).not.toHaveBeenCalled();
  });

});
