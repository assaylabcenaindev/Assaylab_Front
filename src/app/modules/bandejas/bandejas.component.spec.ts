import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { OrdenTrabajoDetalle } from '../../core/models/orden-trabajo.model';
import { OrdenesTrabajoService } from '../../core/services/ordenes-trabajo.service';
import { BandejasComponent } from './bandejas.component';

describe('BandejasComponent', () => {
  let fixture: ComponentFixture<BandejasComponent>;
  let api: jasmine.SpyObj<OrdenesTrabajoService>;
  const orden = {
    id: 'ot-1', numeroOrden: '2026-00001', estado: 'Pendiente', prioridad: 'Normal',
    creadaEn: '2026-10-19T00:00:00Z', avancePorcentaje: 0, totalAnalisis: 1,
    analisisCompletados: 0, muestras: ['Agua'], analistasAsignados: [],
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<OrdenesTrabajoService>('OrdenesTrabajoService', ['listarGeneral', 'listarPersonal', 'obtener', 'tomar', 'enviarAInforme']);
    api.listarGeneral.and.returnValue(of([orden]));
    api.listarPersonal.and.returnValue(of([]));
    TestBed.configureTestingModule({
      imports: [BandejasComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: OrdenesTrabajoService, useValue: api },
        { provide: AuthService, useValue: {
          getCurrentUser: () => ({ id: 'u-1' }),
          tienePermiso: (permiso: string) => permiso === 'OT_CERRAR',
        } },
      ],
    });
    fixture = TestBed.createComponent(BandejasComponent);
  });

  it('muestra la bandeja general y sus estados vacíos', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.general.length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('2026-00001');

    fixture.componentInstance.cambiarVista('editables');
    expect(fixture.componentInstance.ordenesVisibles).toEqual([]);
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
    expect(fixture.componentInstance.detalle?.analistasAsignados[0].nombre).toBe('Analista Uno');
    expect(fixture.componentInstance.general.length).toBe(1);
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
});
