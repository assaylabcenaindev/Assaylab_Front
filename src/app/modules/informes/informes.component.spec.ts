import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { InformeHistoricoResumen, InformesService } from '../../core/services/informes.service';
import { InformesComponent } from './informes.component';

describe('InformesComponent', () => {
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
      providers: [provideZonelessChangeDetection(),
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
  it('muestra las observaciones del cliente en la bandeja interna de corrección', async () => {
    const api = jasmine.createSpyObj<InformesService>('InformesService', ['listarPendientes', 'listarFinales']);
    api.listarFinales.and.returnValue(of({ items: [], pagina: 1, total: 0 }));
    api.listarPendientes.and.returnValue(of({ items: [{ ordenTrabajoId: 'ot-1', informeId: 'i-1', numeroOrden: 'OT-PRUEBA', clienteNombre: 'Cliente prueba', clienteEmail: '', cantidadAnalisis: 12, estado: 'ObservacionesPendientes', observacionRevision: 'Observación del cliente: Corregir descripción de la muestra' }], pagina: 1, haySiguiente: false }));
    await TestBed.configureTestingModule({ imports: [InformesComponent], providers: [provideZonelessChangeDetection(), { provide: InformesService, useValue: api }, { provide: AuthService, useValue: { tienePermiso: (permiso: string) => permiso === 'INFORME_REVISAR' } }] }).compileComponents();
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
    await TestBed.configureTestingModule({ imports: [InformesComponent], providers: [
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
    await TestBed.configureTestingModule({ imports: [InformesComponent], providers: [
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
      'crearVistaPrevia', 'emitirFinal', 'enviarVistaPrevia',
    ]);
    const orden = { ordenTrabajoId: 'ot-1', numeroOrden: 'OT-PRUEBA', clienteNombre: 'Cliente prueba',
      clienteEmail: '', cantidadAnalisis: 12 };
    const base = { id: 'i-1', ordenTrabajoId: orden.ordenTrabajoId, numeroVersion: 1 };
    api.listarPendientes.and.returnValue(of({ items: [orden], pagina: 1, haySiguiente: false }));
    api.obtenerFirmaActiva.and.returnValue(of());
    api.obtenerSelloActivo.and.returnValue(of());
    api.crearVistaPrevia.and.returnValue(of({ ...base, estado: 'EnRevision' }));
    api.emitirFinal.and.returnValue(of({ ...base, estado: 'Emitido' }));
    await TestBed.configureTestingModule({ imports: [InformesComponent], providers: [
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
