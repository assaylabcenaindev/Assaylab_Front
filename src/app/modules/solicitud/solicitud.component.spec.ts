import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import { SolicitudBorradorSesionService } from '../../core/services/solicitud-borrador-sesion.service';
import { SolicitudesService, SolicitudRespuesta } from '../../core/services/solicitudes.service';
import { SolicitudComponent } from './solicitud.component';

describe('SolicitudComponent', () => {
  let api: jasmine.SpyObj<SolicitudesService>;
  let confirmacion: jasmine.SpyObj<ConfirmacionService>;
  const persistida: SolicitudRespuesta = {
    id: '0199b4aa-1000-7000-8000-000000000002', numeroOrden: '2026-00001', estado: 'BORRADOR',
    clienteId: '0199b4aa-1000-7000-8000-000000000003',
    cliente: { id: '0199b4aa-1000-7000-8000-000000000003', identificacion: '0991234567001', razonSocial: 'Cliente persistido' },
    datosInforme: {}, entrega: {},
    tipoServicio: 'AGUA',
    casoEstudioId: '0199b4aa-1000-7000-8000-000000000004',
    muestras: [{ id: '0199b4aa-1000-7000-8000-000000000001', nombre: 'Muestra persistida', analisisIds: [] }],
    analisisIds: [], version: 4,
  };

  beforeEach(() => {
    confirmacion = jasmine.createSpyObj<ConfirmacionService>('ConfirmacionService', ['confirmar']);
    confirmacion.confirmar.and.returnValue(Promise.resolve(true));
    api = jasmine.createSpyObj<SolicitudesService>('SolicitudesService', ['casos', 'listar', 'obtener', 'crear', 'actualizar', 'eliminarBorrador', 'validar', 'enviarRevision', 'estadoCorreoRevision', 'reenviarRevision', 'analisisPorCaso', 'analisisDisponibles', 'analisisDisponiblesPaginados', 'analisisSeleccionados']);
    api.casos.and.returnValue(of([]));
    api.listar.and.returnValue(of({ items: [persistida], pagina: 1, tamano: 50, total: 1 }));
    api.obtener.and.returnValue(of(persistida));
    api.analisisPorCaso.and.returnValue(of([]));
    api.analisisDisponibles.and.returnValue(of([]));
    api.analisisDisponiblesPaginados.and.returnValue(of({ items: [], pagina: 1, tamano: 20, total: 0 }));
    api.analisisSeleccionados.and.returnValue(of([]));
    api.estadoCorreoRevision.and.returnValue(of(null));
    TestBed.configureTestingModule({
      imports: [SolicitudComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: SolicitudesService, useValue: api },
        { provide: ConfirmacionService, useValue: confirmacion },
        { provide: AuthService, useValue: { tienePermiso: (permiso: string) => permiso === 'SOLICITUD_EDITAR' } },
      ],
    });
  });

  it('no carga catálogos ni listados hasta abrir la vista que los necesita', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.ngOnInit();
    expect(api.listar).not.toHaveBeenCalled();
    expect(api.analisisDisponiblesPaginados).not.toHaveBeenCalled();
  });

  it('recupera una solicitud nueva al volver desde otro módulo', () => {
    const base = TestBed.createComponent(SolicitudComponent).componentInstance;
    const formulario = base.formulario.getRawValue();
    formulario.cliente.razonSocial = 'Solicitud sin guardar';
    formulario.casoEstudioId = 'caso-formulas';
    formulario.muestras[0].nombre = 'Muestra temporal';
    formulario.muestras[0].analisisIds = ['humedad'];
    TestBed.inject(SolicitudBorradorSesionService).guardar({
      version: 1,
      pasoActual: 5,
      indiceMuestraAnalisis: 0,
      formulario,
    });

    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.ngOnInit();

    expect(componente.pasoActual).toBe(5);
    expect(componente.formulario.controls.cliente.controls.razonSocial.value).toBe('Solicitud sin guardar');
    expect(componente.muestras.at(0).get('nombre')?.value).toBe('Muestra temporal');
    expect(componente.seleccionados).toEqual(['humedad']);
    expect(api.analisisSeleccionados).toHaveBeenCalledWith(['humedad']);
    expect(api.analisisDisponiblesPaginados).not.toHaveBeenCalled();
    expect(componente.aviso).toContain('Recuperamos');
  });

  it('mantiene el avance al navegar, pero no depende del almacenamiento del navegador', () => {
    const servicio = TestBed.inject(SolicitudBorradorSesionService);
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.ngOnInit();
    componente.formulario.controls.cliente.patchValue({
      identificacion: '0991234567001',
      razonSocial: 'Solicitud en navegación',
    });
    componente.formulario.markAsDirty();
    componente.pasoActual = 4;
    TestBed.flushEffects();
    (componente as unknown as { persistirBorradorLocal(): void }).persistirBorradorLocal();

    expect(servicio.obtener()?.pasoActual).toBe(4);
    expect(sessionStorage.length).toBe(0);
  });

  it('separa creación y solicitudes guardadas en pestañas con páginas de veinte', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;

    componente.cambiarPestana('guardadas');

    expect(componente.pestanaActiva).toBe('guardadas');
    expect(api.listar).toHaveBeenCalledWith(1, 20, '', 'borradores');
    expect(componente.totalSolicitudes).toBe(1);
  });

  it('separa el seguimiento de los borradores y consulta solo registros enviados', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;

    componente.cambiarPestana('estado');

    expect(componente.pestanaActiva).toBe('estado');
    expect(api.listar).toHaveBeenCalledWith(1, 20, '', 'seguimiento');
  });

  it('muestra una sola lista de análisis y solicita veinte elementos por página', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    api.analisisDisponiblesPaginados.and.returnValues(
      of({ items: [], pagina: 1, tamano: 20, total: 36 }),
      of({ items: [], pagina: 2, tamano: 20, total: 36 }),
    );

    componente.pasoActual = 5;
    componente.ngOnInit();
    componente.cambiarPaginaAnalisis(2);

    expect(componente.totalPaginasAnalisis).toBe(2);
    expect(api.analisisDisponiblesPaginados).toHaveBeenCalledWith(2, 20, '');
  });

  it('elimina un borrador solo después de dos confirmaciones integradas', async () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    api.eliminarBorrador.and.returnValue(of(void 0));

    componente.cambiarPestana('guardadas');
    await componente.eliminarBorrador(persistida);

    expect(confirmacion.confirmar).toHaveBeenCalledTimes(2);
    expect(confirmacion.confirmar.calls.mostRecent().args[0].textoConfirmar).toBe('Eliminar definitivamente');
    expect(api.eliminarBorrador).toHaveBeenCalledWith(persistida.id, persistida.version);
  });

  it('abre el formulario al continuar un borrador guardado', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.pestanaActiva = 'guardadas';
    spyOn(window, 'scrollTo');

    componente.editar(persistida);

    expect(api.obtener).toHaveBeenCalledWith(persistida.id);
    expect(componente.pestanaActiva).toBe('crear');
    expect(componente.editando?.id).toBe(persistida.id);
    expect(componente.formulario.controls.cliente.controls.razonSocial.value).toBe('Cliente persistido');
  });

  it('puede reenviar la revisión pendiente sin volver a generar la solicitud', async () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.editando = {
      ...persistida, estado: 'PendienteRevisionCliente',
      revisionCliente: { id: 'revision', numeroRevision: 1, estado: 'Pendiente', enviadaEn: '2026-11-14T05:18:00Z' },
    };
    api.reenviarRevision.and.returnValue(of({ destinatario: 'cliente@example.invalid', estado: 'Pendiente' }));

    await componente.reenviarCorreoRevision();

    expect(api.reenviarRevision).toHaveBeenCalledWith(persistida.id);
    expect(api.enviarRevision).not.toHaveBeenCalled();
    expect(componente.estadoCorreoLegible).toBe('En cola');
    expect(componente.editando.revisionCliente?.numeroRevision).toBe(1);
  });

  it('envía el filtro de etapa al buscar solicitudes guardadas', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.filtro = '2026-00001';
    componente.grupoEstado = 'borradores';

    componente.buscar();

    expect(api.listar).toHaveBeenCalledWith(1, 20, '2026-00001', 'borradores');
  });

  it('conserva el UUID de la muestra al editar y actualizar', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.editar(persistida);
    api.actualizar.and.returnValue(of(persistida));
    componente.guardar();
    expect(api.actualizar).toHaveBeenCalledWith(persistida.id, 4, jasmine.objectContaining({
      casoEstudioId: persistida.casoEstudioId,
      muestras: [jasmine.objectContaining({ id: persistida.muestras[0].id })],
    }));
  });

  it('incorpora los análisis existentes a la primera sección y los conserva al quitarla', async () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.alternarAnalisis('humedad', true);
    componente.agregarSeccion();
    componente.renombrarSeccion(0, 'Ensayos fisicoquímicos');
    componente.alternarAnalisis('proteina', true);
    expect(componente.seccionesActuales[0].analisisIds).toEqual(['humedad', 'proteina']);
    expect(componente.analisisSinSeccion).toEqual([]);
    await componente.quitarSeccion(0);
    expect(componente.seccionesActuales).toEqual([]);
    expect(componente.analisisSinSeccion).toEqual(['humedad', 'proteina']);
    expect(componente.muestras.at(0).get('analisisIds')?.value).toEqual(['humedad', 'proteina']);
  });

  it('al limpiar la búsqueda conserva los seleccionados y cierra el catálogo hasta volver a abrirlo', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.pasoActual = 5;
    componente.ngOnInit();
    componente.alternarAnalisis('humedad', true);
    componente.cambiarBusquedaAnalisis('humedad');
    componente.limpiarBusquedaAnalisis();
    expect(componente.seleccionados).toEqual(['humedad']);
    expect(componente.mostrarCatalogo).toBeFalse();
    expect(api.analisisDisponiblesPaginados).toHaveBeenCalledTimes(1);
    componente.verCatalogo();
    expect(componente.mostrarCatalogo).toBeTrue();
    expect(api.analisisDisponiblesPaginados).toHaveBeenCalledTimes(2);
  });

  it('conserva una selección de análisis diferente para cada muestra', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.formulario.controls.cliente.patchValue({ identificacion: '0991234567001', razonSocial: 'Cliente' });
    componente.muestras.at(0).patchValue({ nombre: 'Panela' });
    componente.alternarAnalisis('humedad', true);
    componente.agregarMuestra();
    componente.muestras.at(1).patchValue({ nombre: 'Agua' });
    componente.alternarAnalisis('sodio', true);
    api.crear.and.returnValue(of(persistida));

    componente.guardar();

    const payload = api.crear.calls.mostRecent().args[0];
    expect(payload.muestras[0].analisisIds).toEqual(['humedad']);
    expect(payload.muestras[1].analisisIds).toEqual(['sodio']);
    expect(payload.analisisIds).toEqual(['humedad', 'sodio']);
  });

  it('bloquea el avance y muestra errores cuando faltan campos obligatorios', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    spyOn(window, 'scrollTo');

    componente.continuarPaso();

    expect(componente.pasoActual).toBe(1);
    expect(componente.mensajePaso).toContain('campos marcados con *');
    expect(componente.campoConError(componente.formulario.controls.cliente.controls.identificacion, 1)).toBeTrue();

    componente.formulario.controls.cliente.patchValue({
      identificacion: '0991234567001',
      razonSocial: 'Cliente',
      email: 'cliente@prueba.local',
      direccion: 'Quito',
    });
    componente.continuarPaso();

    expect(componente.pasoActual).toBe(2);
    expect(componente.mensajePaso).toBe('');
  });

  it('exige análisis en cada muestra antes de llegar a entrega sin caso obligatorio', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.pasoActual = 5;
    spyOn(window, 'scrollTo');

    componente.continuarPaso();

    expect(componente.pasoActual).toBe(5);
    expect(componente.faltaAnalisis(componente.muestras.at(0))).toBeTrue();
    expect(componente.mensajePaso).toContain('al menos un análisis');

    componente.muestras.at(0).get('analisisIds')?.setValue(['humedad']);
    componente.continuarPaso();

    expect(componente.pasoActual).toBe(6);
  });

  it('conserva la nueva versión devuelta por validar antes de editar', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.editar(persistida);
    api.validar.and.returnValue(of({ completa: false, faltantes: ['analisis'], version: 7 }));
    api.actualizar.and.returnValue(of({ ...persistida, version: 8 }));

    componente.validar();
    componente.guardar();

    expect(componente.faltantesLegibles).toEqual(['Al menos un análisis']);
    expect(api.actualizar).toHaveBeenCalledWith(persistida.id, 7, jasmine.any(Object));
  });

  it('copia facturación al informe sin vincular después ambos bloques', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.formulario.controls.cliente.patchValue({
      identificacion: '0991234567001', razonSocial: 'Facturación', email: 'factura@prueba.local', direccion: 'Dirección 1', telefono: '111', celular: '222',
    });

    componente.copiarFacturacionAlInforme();
    componente.formulario.controls.cliente.controls.razonSocial.setValue('Facturación editada');

    expect(componente.formulario.controls.datosInforme.controls.razonSocial.value).toBe('Facturación');
    expect(componente.formulario.controls.datosInforme.controls.telefono.value).toBe('111');
  });

  it('envía enums S09 como cadenas y omite fechas vacías', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.formulario.controls.cliente.patchValue({ identificacion: '0991234567001', razonSocial: 'Cliente S09' });
    const muestra = componente.muestras.at(0);
    muestra.patchValue({ nombre: 'Producto', conservacion: 'refrigeracion' });
    muestra.get('superficie')?.patchValue({ aplica: true, tipo: 'inerte', descripcion: 'Mesa' });
    componente.formulario.controls.entrega.patchValue({ formaInforme: 'fisicoYDigital' });
    api.crear.and.returnValue(of(persistida));

    componente.guardar();

    const payload = api.crear.calls.mostRecent().args[0];
    expect(payload.entrega?.formaInforme).toBe('fisicoYDigital');
    expect(payload.muestras[0].conservacion).toBe('refrigeracion');
    expect(payload.muestras[0].superficie?.tipo).toBe('inerte');
    expect(payload.muestras[0].fechaElaboracion).toBeUndefined();
  });

  it('inicia solicitudes nuevas con entrega digital y sin responsables anticipados', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;

    const entrega = componente.formulario.controls.entrega.getRawValue();

    expect(entrega.formaInforme).toBe('digital');
    expect(entrega.entregadoPor).toBe('');
    expect(entrega.recibidoPor).toBe('');
    expect(entrega.fechaEnvio).toBe('');
    expect(entrega.fechaRecepcion).toBe('');
  });

  it('guarda, valida y envía al cliente desde generar solicitud de análisis', async () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.formulario.controls.cliente.patchValue({ identificacion: '0991234567001', razonSocial: 'Cliente', email: 'cliente@prueba.local', direccion: 'Quito' });
    componente.formulario.controls.datosInforme.patchValue({ identificacion: '0991234567001', razonSocial: 'Cliente', destinatario: 'Calidad', email: 'cliente@prueba.local', direccion: 'Quito' });
    componente.formulario.controls.tipoServicio.setValue('Físico-químico');
    componente.muestras.at(0).patchValue({ nombre: 'Panela', matriz: 'Alimento', cantidad: '1 kg', conservacion: 'ambiente', descripcion: 'Panela molida', muestraTomadaPor: 'Cliente', tipoEnvase: 'Funda', contenidoDeclarado: '1 kg', analisisIds: ['humedad'] });
    api.crear.and.returnValue(of({ ...persistida, entrega: { formaInforme: 'digital' } }));
    api.validar.and.returnValue(of({ completa: true, faltantes: [], version: 5 }));
    api.enviarRevision.and.returnValue(of({ ...persistida, estado: 'PENDIENTEREVISIONCLIENTE', version: 6, entrega: { formaInforme: 'digital' } }));

    await componente.generarSolicitud();

    expect(confirmacion.confirmar).toHaveBeenCalledWith(jasmine.objectContaining({ textoConfirmar: 'Generar y enviar' }));
    expect(api.crear).toHaveBeenCalled();
    expect(api.validar).toHaveBeenCalledWith(persistida.id);
    expect(api.enviarRevision).toHaveBeenCalledWith(persistida.id);
    expect(componente.editando?.estado).toBe('PENDIENTEREVISIONCLIENTE');
    expect(componente.aviso).toContain('quedó en cola de correo');
  });
});
