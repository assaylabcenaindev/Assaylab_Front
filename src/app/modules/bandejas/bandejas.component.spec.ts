import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import { OrdenTrabajoDetalle } from '../../core/models/orden-trabajo.model';
import { OrdenesTrabajoService } from '../../core/services/ordenes-trabajo.service';
import { BandejasComponent } from './bandejas.component';

describe('BandejasComponent', () => {
  let fixture: ComponentFixture<BandejasComponent>;
  let api: jasmine.SpyObj<OrdenesTrabajoService>;
  let confirmacion: jasmine.SpyObj<ConfirmacionService>;
  let navegar: jasmine.Spy;
  let ordenIdInicial: string | null;
  const orden = {
    id: 'ot-1', numeroOrden: '2026-00001', estado: 'Pendiente', prioridad: 'Normal',
    creadaEn: '2026-10-19T00:00:00Z', avancePorcentaje: 0, totalAnalisis: 1,
    analisisCompletados: 0, muestras: ['Agua'], analistasAsignados: [],
  };

  beforeEach(() => {
    ordenIdInicial = null;
    api = jasmine.createSpyObj<OrdenesTrabajoService>('OrdenesTrabajoService', ['listarGeneral', 'listarPersonal', 'obtener', 'tomar', 'dejar', 'tomarAnalisis', 'liberarAnalisis', 'seleccionarVariante', 'enviarAInforme']);
    confirmacion = jasmine.createSpyObj<ConfirmacionService>('ConfirmacionService', ['confirmar']);
    confirmacion.confirmar.and.resolveTo(true);
    api.listarGeneral.and.returnValue(of([orden]));
    api.listarPersonal.and.returnValue(of([]));
    TestBed.configureTestingModule({
      imports: [BandejasComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: {
          snapshot: { queryParamMap: { get: (clave: string) => clave === 'ordenId' ? ordenIdInicial : null } },
        } },
        { provide: OrdenesTrabajoService, useValue: api },
        { provide: ConfirmacionService, useValue: confirmacion },
        { provide: AuthService, useValue: {
          getCurrentUser: () => ({ id: 'u-1' }),
          tienePermiso: (permiso: string) => permiso === 'OT_CERRAR',
        } },
      ],
    });
    fixture = TestBed.createComponent(BandejasComponent);
    navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
  });

  it('muestra la bandeja general y sus estados vacíos', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.general.length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('2026-00001');

    fixture.componentInstance.cambiarVista('editables');
    expect(fixture.componentInstance.ordenesVisibles).toEqual([]);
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

});
