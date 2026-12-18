import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { EMPTY, map, of, Subject, throwError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import { OrdenTrabajoDetalle } from '../../core/models/orden-trabajo.model';
import { OrdenesTrabajoService } from '../../core/services/ordenes-trabajo.service';
import { SolicitudesService } from '../../core/services/solicitudes.service';
import { BandejasComponent } from './bandejas.component';

describe('BandejasComponent', () => {
  let fixture: ComponentFixture<BandejasComponent>;
  let api: jasmine.SpyObj<OrdenesTrabajoService>;
  let confirmacion: jasmine.SpyObj<ConfirmacionService>;
  let navegar: jasmine.Spy;
  let ordenIdInicial: string | null;
  let muestrasApi: jasmine.SpyObj<SolicitudesService>;
  const orden = {
    id: 'ot-1', numeroOrden: '2026-00001', estado: 'Pendiente', prioridad: 'Normal',
    creadaEn: '2026-10-19T00:00:00Z', avancePorcentaje: 0, totalAnalisis: 1,
    analisisCompletados: 0, muestras: ['Agua'], analistasAsignados: [],
  };

  beforeEach(() => {
    ordenIdInicial = null;
    api = jasmine.createSpyObj<OrdenesTrabajoService>('OrdenesTrabajoService', ['listarGeneral', 'listarPersonal', 'obtener', 'bandeja', 'paginaAnalisis', 'tomar', 'dejar', 'tomarAnalisis', 'liberarAnalisis', 'seleccionarVariante', 'enviarAInforme']);
    confirmacion = jasmine.createSpyObj<ConfirmacionService>('ConfirmacionService', ['confirmar']);
    confirmacion.confirmar.and.resolveTo(true);
    muestrasApi = jasmine.createSpyObj('SolicitudesService', ['datosMuestraOrden']);
    muestrasApi.datosMuestraOrden.and.returnValue(of({ id: 'sol', version: 3, estado: 'EnAnalisis',
      puedeEditar: true, puedeResultados: true, muestras: [] }));
    api.listarGeneral.and.returnValue(of([orden]));
    api.listarPersonal.and.returnValue(of([]));
    api.bandeja.and.callFake((vista, pagina) =>
      (vista === 'general' || vista === 'todas' ? api.listarGeneral() : api.listarPersonal(vista))
        .pipe(map(items => ({ items, pagina, haySiguiente: false }))));
    api.paginaAnalisis.and.callFake((id, pagina) => api.obtener(id).pipe(map(detalle => ({
      detalle, pagina, total: detalle.analisis.length, disponibles: 0, enCurso: 0, completados: 0,
    }))));
    TestBed.configureTestingModule({
      imports: [BandejasComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(),
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: {
          snapshot: { queryParamMap: { get: (clave: string) => clave === 'ordenId' ? ordenIdInicial : null } },
        } },
        { provide: OrdenesTrabajoService, useValue: api },
        { provide: SolicitudesService, useValue: muestrasApi },
        { provide: ConfirmacionService, useValue: confirmacion },
        { provide: AuthService, useValue: {
          getCurrentUser: () => ({ id: 'u-1' }),
          tienePermiso: (permiso: string) => ['OT_CERRAR', 'OT_TOMAR', 'RESULTADO_REGISTRAR'].includes(permiso),
        } },
      ],
    });
    fixture = TestBed.createComponent(BandejasComponent);
    navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
  });

  it('conserva el editor al alternar pestañas y confirma el descarte al cerrar', async () => {
    const c = fixture.componentInstance;
    c.detalle = { ...orden, solicitudId: 'sol', cotizacionId: 'cot', analisis: [] } as OrdenTrabajoDetalle;
    c.abrirDatosMuestra();
    fixture.detectChanges();
    await fixture.whenStable();
    const editor = c.editorMuestra;
    expect(editor).toBeDefined();
    c.datosMuestraPendientes = true;
    c.mostrarDatosMuestra = false;
    fixture.detectChanges();
    expect(c.editorMuestra).toBe(editor);
    confirmacion.confirmar.and.resolveTo(false);
    c.cerrarDetalle();
    await fixture.whenStable();
    expect(c.detalle).toBeDefined();
    confirmacion.confirmar.and.resolveTo(true);
    c.cerrarDetalle();
    await fixture.whenStable();
    expect(c.detalle).toBeUndefined();
  });
  it('no cierra ni envía la OT mientras hay guardado o cambios de muestra pendientes', () => {
    const c = fixture.componentInstance;
    c.detalle = { ...orden, estado: 'Completada', solicitudId: 'sol', cotizacionId: 'cot',
      analistasAsignados: [{ usuarioId: 'u-1', nombre: 'Analista', tomadaEn: '' }], analisis: [] };
    c.datosMuestraGuardando = true;
    c.cerrarDetalle();
    expect(c.detalle).toBeDefined();
    c.datosMuestraPendientes = true;
    c.enviarAInforme();
    expect(api.enviarAInforme).not.toHaveBeenCalled();
  });

  it('muestra la bandeja general y sus estados vacíos', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.general.length).toBe(1);
    expect(fixture.nativeElement.querySelector('tbody tr').textContent).toContain('2026-00001');

    fixture.componentInstance.cambiarVista('editables');
    expect(fixture.componentInstance.ordenesVisibles).toEqual([]);
  });

  it('aplica los filtros a la bandeja y los conserva al cambiar de página o pestaña', () => {
    const componente = fixture.componentInstance;
    fixture.detectChanges();
    componente.filtros.buscar = 'Agua';
    componente.filtros.prioridad = 'Normal';
    componente.buscarOrdenes();
    expect(api.bandeja).toHaveBeenCalledWith('general', 1, jasmine.objectContaining({ buscar: 'Agua', prioridad: 'Normal' }));
    componente.cargar(2);
    expect(api.bandeja).toHaveBeenCalledWith('general', 2, jasmine.objectContaining({ buscar: 'Agua', prioridad: 'Normal' }));

    componente.cambiarVista('completadas');
    expect(componente.filtros.buscar).toBe('');
    expect(api.bandeja).toHaveBeenCalledWith('completadas', 1, undefined);
    componente.cambiarVista('general');
    expect(componente.filtros.buscar).toBe('Agua');
    componente.limpiarFiltros();
    expect(componente.tieneFiltrosAplicados).toBeFalse();
  });

  it('reabre la misma orden al volver desde un resultado completado', async () => {
    ordenIdInicial = 'ot-1';
    api.obtener.and.returnValue(of({
      ...orden, solicitudId: 's-1', cotizacionId: 'c-1',
      analistasAsignados: [{ usuarioId: 'u-1', nombre: 'Analista Uno', tomadaEn: '2026-10-19T00:00:00Z' }],
      analisis: [],
    }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(api.obtener).toHaveBeenCalledWith('ot-1');
    expect(fixture.componentInstance.vista).toBe('editables');
    expect(fixture.componentInstance.detalle?.id).toBe('ot-1');
  });

  it('muestra una orden ya completada sin pedir tomarla nuevamente', async () => {
    ordenIdInicial = 'ot-1';
    api.obtener.and.returnValue(of({
      ...orden, estado: 'Completada', solicitudId: 's-1', cotizacionId: 'c-1',
      analistasAsignados: [], analisis: [],
    }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.vista).toBe('completadas');
    expect(fixture.componentInstance.detalle?.id).toBe('ot-1');
    expect(fixture.componentInstance.preguntaAsignacion).toBeFalse();
  });

  it('permite dejar una orden sin análisis propios y actualiza la bandeja', async () => {
    const detalle: OrdenTrabajoDetalle = {
      ...orden, solicitudId: 's-1', cotizacionId: 'c-1',
      analistasAsignados: [{ usuarioId: 'u-1', nombre: 'Analista Uno', tomadaEn: '2026-10-19T00:00:00Z' }],
      analisis: [],
    };
    api.dejar.and.returnValue(of(void 0));
    fixture.componentInstance.detalle = detalle;
    fixture.componentInstance.vista = 'editables';

    await fixture.componentInstance.dejarOrden(detalle);

    expect(confirmacion.confirmar).toHaveBeenCalledWith(jasmine.objectContaining({ textoConfirmar: 'Dejar orden' }));
    expect(api.dejar).toHaveBeenCalledWith('ot-1');
    expect(fixture.componentInstance.detalle).toBeUndefined();
    expect(fixture.componentInstance.vista).toBe('general');
    expect(fixture.componentInstance.aviso).toContain('Dejaste la orden');
  });

  it('explica qué análisis debe liberar antes de dejar la orden', async () => {
    const detalle: OrdenTrabajoDetalle = {
      ...orden, solicitudId: 's-1', cotizacionId: 'c-1',
      analistasAsignados: [{ usuarioId: 'u-1', nombre: 'Analista Uno', tomadaEn: '2026-10-19T00:00:00Z' }],
      analisis: [{
        id: 'a-1', muestraId: 'm-1', muestraNombre: 'Agua', analisisId: 'x-1',
        codigoAnalisis: 'HUMEDAD', descripcionAnalisis: 'Humedad', estado: 'EnProceso',
        tipoCaptura: 'directa', analistaAsignadoId: 'u-1',
      }],
    };
    fixture.componentInstance.detalle = detalle;

    await fixture.componentInstance.dejarOrden(detalle);

    expect(fixture.componentInstance.errorDetalle).toContain('Humedad');
    expect(confirmacion.confirmar).not.toHaveBeenCalled();
    expect(api.dejar).not.toHaveBeenCalled();
  });

  it('pregunta antes de tomar y permite que otro analista siga visible', async () => {
    api.obtener.and.returnValue(of({
      ...orden, solicitudId: 's-1', cotizacionId: 'c-1', documentoId: 'd-1',
      analisis: [{ id: 'a-1', muestraId: 'm-1', muestraNombre: 'Agua', analisisId: 'x-1', codigoAnalisis: 'ANA-01', descripcionAnalisis: 'pH', estado: 'Pendiente', tipoCaptura: 'directa' }],
    }));
    api.tomar.and.returnValue(of({ id: 'as-1', ordenTrabajoId: 'ot-1', usuarioId: 'u-1', nombreAnalista: 'Analista Uno', tomadaEn: '2026-10-19T00:00:00Z' }));
    fixture.detectChanges();
    fixture.componentInstance.abrir(orden);
    expect(fixture.componentInstance.preguntaAsignacion).toBeTrue();

    fixture.componentInstance.responderAsignacion(true);
    expect(api.tomar).toHaveBeenCalledWith('ot-1');
    expect(fixture.componentInstance.vista).toBe('editables');
    expect(fixture.componentInstance.detalle).toBeUndefined();
    expect(fixture.componentInstance.aviso).toContain('Ábrela allí');
    expect(fixture.componentInstance.general.length).toBe(1);
  });

  it('oculta las acciones de análisis en el resumen general', async () => {
    const detalle: OrdenTrabajoDetalle = {
      ...orden,
      solicitudId: 's-1',
      cotizacionId: 'c-1',
      analistasAsignados: [{ usuarioId: 'u-1', nombre: 'Analista', tomadaEn: '2026-10-19T00:00:00Z' }],
      analisis: [{
        id: 'a-1', muestraId: 'm-1', muestraNombre: 'Agua', analisisId: 'x-1',
        codigoAnalisis: 'ANA-01', descripcionAnalisis: 'pH', estado: 'Pendiente', tipoCaptura: 'directa',
      }],
    };
    fixture.componentInstance.detalle = detalle;
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).not.toContain('Tomar análisis');
    expect(fixture.nativeElement.textContent).toContain('Resumen de la orden');
  });

  it('habilita las acciones de análisis únicamente en Mis análisis', async () => {
    const detalle: OrdenTrabajoDetalle = {
      ...orden,
      solicitudId: 's-1',
      cotizacionId: 'c-1',
      analistasAsignados: [{ usuarioId: 'u-1', nombre: 'Analista', tomadaEn: '2026-10-19T00:00:00Z' }],
      analisis: [{
        id: 'a-1', muestraId: 'm-1', muestraNombre: 'Agua', analisisId: 'x-1',
        codigoAnalisis: 'ANA-01', descripcionAnalisis: 'pH', estado: 'Pendiente', tipoCaptura: 'directa',
      }],
    };
    fixture.componentInstance.vista = 'editables';
    fixture.componentInstance.detalle = detalle;
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Tomar análisis');
  });

  it('presenta un error recuperable cuando falla la consulta', () => {
    api.listarGeneral.and.returnValue(throwError(() => new Error('red')));
    fixture.detectChanges();
    expect(fixture.componentInstance.error).toContain('No se pudieron consultar');
  });

  it('presenta los estados técnicos como texto legible', () => {
    expect(fixture.componentInstance.estadoLegible('EnProceso')).toBe('En proceso');
    expect(fixture.componentInstance.estadoLegible('ENVIADA_A_INFORME')).toBe('Enviada a informe');
    expect(fixture.componentInstance.estadoLegible('EnviadaAInforme')).toBe('Enviada a informe');
  });

  it('cierra una orden completada y actualiza las bandejas', () => {
    const completada: OrdenTrabajoDetalle = {
      ...orden, estado: 'Completada', avancePorcentaje: 100,
      solicitudId: 's-1', cotizacionId: 'c-1', analistasAsignados: [
        { usuarioId: 'u-1', nombre: 'Analista', tomadaEn: '2026-10-19T00:00:00Z' },
      ],
      analisis: [{ id: 'a-1', muestraId: 'm-1', muestraNombre: 'Agua', analisisId: 'x-1', codigoAnalisis: 'ANA-01', descripcionAnalisis: 'pH', estado: 'Completado', tipoCaptura: 'formula', formulaVersion: 2, valorResultado: '7.25', unidadResultado: 'mg/L' }],
    };
    api.enviarAInforme.and.returnValue(of({ ...completada, estado: 'EnviadaAInforme' }));
    fixture.detectChanges();
    fixture.componentInstance.detalle = completada;
    expect(fixture.componentInstance.puedeCerrar(completada)).toBeTrue();
    fixture.componentInstance.enviarAInforme();
    expect(api.enviarAInforme).toHaveBeenCalledWith('ot-1');
    expect(fixture.componentInstance.detalle?.estado).toBe('EnviadaAInforme');
  });

  it('distingue el valor directo de la fórmula congelada y el resultado guardado', () => {
    const directo = { id: 'a-0', muestraId: 'm-1', muestraNombre: 'Agua', analisisId: 'x-0', codigoAnalisis: 'ANA-00', descripcionAnalisis: 'pH', estado: 'Pendiente', tipoCaptura: 'directa' as const };
    expect(fixture.componentInstance.descripcionCaptura(directo)).toContain('Valor directo');
    const analisis = { id: 'a-1', muestraId: 'm-1', muestraNombre: 'Agua', analisisId: 'x-1', codigoAnalisis: 'ANA-01', descripcionAnalisis: 'pH', estado: 'Completado', tipoCaptura: 'formula' as const, formulaVersion: 2, valorResultado: '7.25', unidadResultado: 'mg/L' };
    expect(fixture.componentInstance.descripcionCaptura(analisis)).toContain('V2');
    expect(fixture.componentInstance.resultadoVisible(analisis)).toBe('7.25 mg/L');
  });

  it('distingue consulta y corrección del resultado según el responsable y el cierre', () => {
    const analisis = {
      id: 'a-1', muestraId: 'm-1', muestraNombre: 'Agua', analisisId: 'x-1',
      codigoAnalisis: 'ANA-01', descripcionAnalisis: 'Humedad', estado: 'Completado',
      tipoCaptura: 'formula' as const, analistaAsignadoId: 'u-1',
    };
    const detalle: OrdenTrabajoDetalle = {
      ...orden, solicitudId: 's-1', cotizacionId: 'c-1', analistasAsignados: [], analisis: [analisis],
    };
    expect(fixture.componentInstance.puedeCorregirResultado(detalle, analisis)).toBeTrue();
    expect(fixture.componentInstance.puedeCorregirResultado(detalle, { ...analisis, analistaAsignadoId: 'u-2' })).toBeFalse();
    expect(fixture.componentInstance.puedeCorregirResultado({ ...detalle, estado: 'EnviadaAInforme' }, analisis)).toBeFalse();
  });

  it('elige variante y exige confirmar antes de reiniciar una versión retirada', async () => {
    const detalle: OrdenTrabajoDetalle = {
      ...orden,
      solicitudId: 's-1',
      cotizacionId: 'c-1',
      analistasAsignados: [{ usuarioId: 'u-1', nombre: 'Analista', tomadaEn: '2026-10-19T00:00:00Z' }],
      analisis: [{
        id: 'a-1', muestraId: 'm-1', muestraNombre: 'Agua', analisisId: 'x-1',
        codigoAnalisis: 'ANA-01', descripcionAnalisis: 'pH', estado: 'Pendiente',
        tipoCaptura: 'formula', variantesFormula: [
          { id: 'f-1', numeroVersion: 1, tipo: 'formula', resumen: 'Fórmula V1', unidadResultado: '%' },
          { id: 'f-2', numeroVersion: 2, tipo: 'valorConstante', resumen: 'Valor fijo: 5 %', unidadResultado: '%' },
        ],
      }],
    };
    api.seleccionarVariante.and.returnValue(of({
      ...detalle,
      analisis: [{ ...detalle.analisis[0], formulaVersionId: 'f-2', formulaVersion: 2 }],
    }));
    fixture.componentInstance.detalle = detalle;
    fixture.componentInstance.variantesSeleccionadas['a-1'] = 'f-2';

    await fixture.componentInstance.seleccionarVariante(detalle, 'a-1');

    expect(api.seleccionarVariante).toHaveBeenCalledWith('ot-1', 'a-1', 'f-2', false);
    expect(fixture.componentInstance.detalle?.analisis[0].formulaVersionId).toBe('f-2');
    expect(navegar).toHaveBeenCalledWith(['/registro-resultados', 'ot-1', 'a-1']);
    detalle.analisis[0].formulaVersionId = 'retirada';
    confirmacion.confirmar.and.resolveTo(false);
    api.seleccionarVariante.calls.reset();
    await fixture.componentInstance.seleccionarVariante(detalle, 'a-1');
    expect(api.seleccionarVariante).not.toHaveBeenCalled();
    confirmacion.confirmar.and.resolveTo(true);
    await fixture.componentInstance.seleccionarVariante(detalle, 'a-1');
    expect(api.seleccionarVariante).toHaveBeenCalledWith('ot-1', 'a-1', 'f-2', true);
  });

  it('reserva y libera un análisis sin bloquear toda la orden', () => {
    const detalle: OrdenTrabajoDetalle = {
      ...orden,
      solicitudId: 's-1',
      cotizacionId: 'c-1',
      analistasAsignados: [{ usuarioId: 'u-1', nombre: 'Analista', tomadaEn: '2026-10-19T00:00:00Z' }],
      analisis: [{
        id: 'a-1', muestraId: 'm-1', muestraNombre: 'Agua', analisisId: 'x-1',
        codigoAnalisis: 'ANA-01', descripcionAnalisis: 'pH', estado: 'Pendiente', tipoCaptura: 'directa',
      }],
    };
    const reservado = {
      ...detalle,
      analisis: [{ ...detalle.analisis[0], analistaAsignadoId: 'u-1', analistaAsignadoNombre: 'Analista' }],
    };
    api.tomarAnalisis.and.returnValue(of(reservado));
    api.liberarAnalisis.and.returnValue(of(detalle));
    fixture.componentInstance.detalle = detalle;

    fixture.componentInstance.tomarAnalisis(detalle, detalle.analisis[0]);
    expect(api.tomarAnalisis).toHaveBeenCalledWith('ot-1', 'a-1');
    expect(fixture.componentInstance.esMio(fixture.componentInstance.detalle!.analisis[0])).toBeTrue();
    expect(navegar).toHaveBeenCalledWith(['/registro-resultados', 'ot-1', 'a-1']);

    fixture.componentInstance.liberarAnalisis(reservado, reservado.analisis[0]);
    expect(api.liberarAnalisis).toHaveBeenCalledWith('ot-1', 'a-1');
    expect(fixture.componentInstance.detalle?.analisis[0].analistaAsignadoId).toBeUndefined();
  });

  it('identifica a quien tiene reservado cada análisis y destaca el acceso al resultado', async () => {
    const detalle: OrdenTrabajoDetalle = {
      ...orden, solicitudId: 's-1', cotizacionId: 'c-1',
      analistasAsignados: [{ usuarioId: 'u-1', nombre: 'Ana', rol: 'Analista', tomadaEn: '2026-10-19T00:00:00Z' }],
      analisis: [
        { id: 'a-1', muestraId: 'm-1', muestraNombre: 'Agua', analisisId: 'x-1', codigoAnalisis: 'HUMEDAD', descripcionAnalisis: 'Humedad', estado: 'Pendiente', tipoCaptura: 'directa', analistaAsignadoId: 'u-1', analistaAsignadoNombre: 'Ana', analistaAsignadoRol: 'Analista' },
        { id: 'a-2', muestraId: 'm-1', muestraNombre: 'Agua', analisisId: 'x-2', codigoAnalisis: 'PROTEINA', descripcionAnalisis: 'Proteína', estado: 'Pendiente', tipoCaptura: 'directa', analistaAsignadoId: 'u-2', analistaAsignadoNombre: 'Luis', analistaAsignadoRol: 'Dirección Técnica' },
      ],
    };
    fixture.componentInstance.vista = 'editables';
    fixture.componentInstance.detalle = detalle;
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Reservado para ti · Ana · Analista');
    expect(fixture.nativeElement.textContent).toContain('En curso por Luis · Dirección Técnica');
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('.result-link');
    expect(boton.tagName).toBe('BUTTON');
    expect(boton.textContent).toContain('Registrar resultado');
  });
  it('permite cerrar una apertura pendiente y descarta su respuesta tardía', () => {
    const pendiente = new Subject<OrdenTrabajoDetalle>();
    api.obtener.and.returnValue(pendiente);
    fixture.componentInstance.abrir(orden);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.detail-header .close-button')).not.toBeNull();
    expect(fixture.componentInstance.cargandoDetalle).toBeTrue();
    fixture.componentInstance.cerrarDetalle();
    expect(pendiente.observed).toBeFalse();
    pendiente.next({ ...orden, solicitudId: 's-1', cotizacionId: 'c-1', analisis: [] });
    expect(fixture.componentInstance.detalle).toBeUndefined();
    expect(fixture.componentInstance.modalDetalleAbierto).toBeFalse();
    expect(fixture.componentInstance.cargandoDetalle).toBeFalse();
  });

  it('cancela la orden anterior cuando se abre otra', () => {
    const anterior = new Subject<OrdenTrabajoDetalle>();
    const siguiente = new Subject<OrdenTrabajoDetalle>();
    api.obtener.and.returnValues(anterior, siguiente);
    fixture.componentInstance.abrir(orden);
    fixture.componentInstance.abrir({ id: 'ot-2' });
    expect(anterior.observed).toBeFalse();
    siguiente.next({ ...orden, id: 'ot-2', solicitudId: 's-1', cotizacionId: 'c-1', analisis: [] });
    expect(fixture.componentInstance.detalle?.id).toBe('ot-2');
    expect(fixture.componentInstance.cargandoDetalle).toBeFalse();
  });

  it('termina una espera bloqueada y permite reintentar sin recargar la página', () => {
    jasmine.clock().install();
    try {
      api.obtener.and.returnValue(new Subject<OrdenTrabajoDetalle>());
      fixture.componentInstance.abrir(orden);
      jasmine.clock().tick(25001);
      expect(fixture.componentInstance.cargandoDetalle).toBeFalse();
      expect(fixture.componentInstance.modalDetalleAbierto).toBeTrue();
      expect(fixture.componentInstance.errorDetalle).toContain('reintentar');
      api.obtener.and.returnValue(of({ ...orden, solicitudId: 's-1', cotizacionId: 'c-1', analisis: [] }));
      fixture.componentInstance.reintentarDetalle();
      expect(fixture.componentInstance.detalle?.id).toBe(orden.id);
      expect(fixture.componentInstance.errorDetalle).toBe('');
    } finally { jasmine.clock().uninstall(); }
  });

  it('el refresco pendiente no repone un detalle que ya se cerró', () => {
    fixture.detectChanges();
    fixture.componentInstance.detalle = { ...orden, solicitudId: 's-1', cotizacionId: 'c-1', analisis: [] };
    const pendiente = new Subject<OrdenTrabajoDetalle>();
    api.obtener.and.returnValue(pendiente);
    jasmine.clock().install();
    try {
      // Se llama al mismo refresco del temporizador sin depender de la hora de la prueba.
      (fixture.componentInstance as unknown as { actualizarSilenciosamente(): void }).actualizarSilenciosamente();
      fixture.componentInstance.cerrarDetalle();
      pendiente.next({ ...orden, solicitudId: 's-1', cotizacionId: 'c-1', analisis: [] });
      expect(pendiente.observed).toBeFalse();
      expect(fixture.componentInstance.detalle).toBeUndefined();
    } finally { jasmine.clock().uninstall(); }
  });

  it('prioriza abrir la orden frente a una carga de bandejas todavía pendiente', () => {
    const bandeja = new Subject<typeof orden[]>();
    const apertura = new Subject<OrdenTrabajoDetalle>();
    api.listarGeneral.and.returnValue(bandeja); api.obtener.and.returnValue(apertura);
    fixture.detectChanges();
    expect(bandeja.observed).toBeTrue();
    fixture.componentInstance.abrir(orden);
    expect(bandeja.observed).toBeFalse();
    expect(apertura.observed).toBeTrue();
    expect(fixture.componentInstance.cargando).toBeFalse();
  });

  it('actualiza solo el detalle abierto sin consultar otras tres bandejas', () => {
    fixture.detectChanges();
    api.bandeja.calls.reset();
    const detalle = { ...orden, solicitudId: 's-1', cotizacionId: 'c-1', analisis: [] };
    fixture.componentInstance.detalle = detalle;
    api.obtener.and.returnValue(of(detalle));
    (fixture.componentInstance as unknown as { actualizarSilenciosamente(): void }).actualizarSilenciosamente();
    expect(api.obtener).toHaveBeenCalledWith('ot-1');
    expect(api.bandeja).not.toHaveBeenCalled();
  });

  it('presenta un error recuperable si la lectura termina sin entregar una orden', () => {
    api.obtener.and.returnValue(EMPTY);
    fixture.componentInstance.abrir(orden);
    expect(fixture.componentInstance.cargandoDetalle).toBeFalse();
    expect(fixture.componentInstance.errorDetalle).toContain('reintentar');
    expect(fixture.componentInstance.modalDetalleAbierto).toBeTrue();
  });

  it('limita a veinte segundos la apertura y no la reinicia automáticamente', () => {
    jasmine.clock().install();
    try {
      const pendiente = new Subject<OrdenTrabajoDetalle>(); api.obtener.and.returnValue(pendiente);
      fixture.componentInstance.abrir(orden);
      jasmine.clock().tick(20001);
      expect(fixture.componentInstance.cargandoDetalle).toBeFalse();
      expect(pendiente.observed).toBeFalse();
      jasmine.clock().tick(60000);
      expect(api.obtener).toHaveBeenCalledTimes(1);
      expect(fixture.componentInstance.errorDetalle).toContain('reintentar');
    } finally { jasmine.clock().uninstall(); }
  });

  it('conserva el detalle y reduce los reintentos automáticos cuando falla la conexión', () => {
    fixture.detectChanges();
    const detalle = { ...orden, solicitudId: 's-1', cotizacionId: 'c-1', analisis: [] };
    fixture.componentInstance.detalle = detalle;
    api.obtener.and.returnValue(throwError(() => ({ status: 503 })));
    const refrescar = () => (fixture.componentInstance as unknown as { actualizarSilenciosamente(): void }).actualizarSilenciosamente();
    refrescar(); refrescar();
    expect(api.obtener).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.detalle).toBe(detalle);
    expect(fixture.componentInstance.avisoRefresco).toContain('última información');
  });

  it('conserva el selector de variante entre renderizados de Mis análisis', () => {
    const detalle: OrdenTrabajoDetalle = {
      ...orden, solicitudId: 's-1', cotizacionId: 'c-1',
      analistasAsignados: [{ usuarioId: 'u-1', nombre: 'Analista', tomadaEn: orden.creadaEn }],
      analisis: [{
        id: 'a-1', muestraId: 'm-1', muestraNombre: 'Muestra de prueba', analisisId: 'x-1',
        codigoAnalisis: 'SODIO', descripcionAnalisis: 'Sodio', estado: 'Pendiente',
        tipoCaptura: 'formula', analistaAsignadoId: 'u-1', formulaVersionId: 'retirada',
        variantesFormula: [
          { id: 'f-1', numeroVersion: 1, tipo: 'formula', resumen: 'Fórmula V1', unidadResultado: '%' },
          { id: 'f-2', numeroVersion: 2, tipo: 'formula', resumen: 'Fórmula V2', unidadResultado: '%' },
        ],
      }],
    };
    api.obtener.and.returnValue(of(detalle));
    fixture.componentInstance.vista = 'editables';
    fixture.componentInstance.abrir(orden);
    fixture.detectChanges();
    const selector = fixture.nativeElement.querySelector('.analysis-actions select');
    expect(selector).not.toBeNull();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.analysis-actions select')).toBe(selector);
    // Evita que una regresión deje la cadena de microtareas del NgModel ejecutándose.
    fixture.destroy();
  });

  it('abre doce análisis y mantiene la variante elegida al actualizar la orden', async () => {
    const detalle: OrdenTrabajoDetalle = {
      ...orden, estado: 'EnProceso', solicitudId: 's-1', cotizacionId: 'c-1',
      analistasAsignados: [{ usuarioId: 'u-1', nombre: 'Analista', tomadaEn: orden.creadaEn }],
      analisis: Array.from({ length: 12 }, (_, indice) => ({
        id: `a-${indice}`, muestraId: 'm-1', muestraNombre: 'Muestra de prueba', analisisId: `x-${indice}`,
        codigoAnalisis: `ENSAYO-${indice}`, descripcionAnalisis: `Ensayo ${indice}`,
        estado: indice < 9 ? 'Completado' : 'Pendiente', tipoCaptura: 'formula' as const,
        analistaAsignadoId: indice < 10 ? 'u-1' : null,
        formulaVersionId: indice < 9 ? 'f-1' : null,
        valorResultado: indice < 9 ? '0.00' : null,
        variantesFormula: [
          { id: 'f-1', numeroVersion: 1, tipo: 'formula' as const, resumen: 'Fórmula V1', unidadResultado: '%' },
          { id: 'f-2', numeroVersion: 2, tipo: 'formula' as const, resumen: 'Fórmula V2', unidadResultado: '%' },
          { id: 'f-3', numeroVersion: 3, tipo: 'resultadoDirecto' as const, resumen: 'Resultado directo', unidadResultado: '%' },
        ],
      })),
    };
    const respuesta = new Subject<OrdenTrabajoDetalle>();
    api.obtener.and.returnValue(respuesta);
    fixture.componentInstance.vista = 'editables';
    fixture.detectChanges();
    fixture.componentInstance.abrir(orden);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.detail-modal .loading').textContent).toContain('Cargando orden');
    expect(fixture.nativeElement.textContent).not.toContain('20 segundos');
    await new Promise<void>(resolve => queueMicrotask(() => {
      respuesta.next(detalle);
      resolve();
    }));
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelectorAll('.analysis-row').length).toBe(12);
    expect(fixture.nativeElement.querySelector('.detail-modal .loading')).toBeNull();
    expect(api.obtener).toHaveBeenCalledTimes(1);
    const selector: HTMLSelectElement = fixture.nativeElement.querySelector('.analysis-actions select');
    selector.value = 'f-2';
    selector.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(fixture.componentInstance.variantesSeleccionadas['a-9']).toBe('f-2');

    // Una respuesta nueva crea objetos nuevos; las filas y NgModel deben conservar su identidad.
    api.obtener.and.returnValue(of(structuredClone(detalle)));
    (fixture.componentInstance as unknown as { actualizarSilenciosamente(): void }).actualizarSilenciosamente();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.analysis-actions select')).toBe(selector);
    expect(selector.value).toBe('f-2');
    expect(fixture.nativeElement.querySelectorAll('.analysis-row').length).toBe(12);

    // Si otra persona queda asignada, se retira el selector propio y se muestra su responsable.
    const actualizada = structuredClone(detalle);
    actualizada.analisis[9].analistaAsignadoId = 'u-2';
    actualizada.analisis[9].analistaAsignadoNombre = 'Otro analista';
    api.obtener.and.returnValue(of(actualizada));
    (fixture.componentInstance as unknown as { actualizarSilenciosamente(): void }).actualizarSilenciosamente();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.analysis-actions select')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('En curso por Otro analista');
  });

});
