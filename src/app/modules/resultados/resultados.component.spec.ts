import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ResultadosService } from '../../core/services/resultados.service';
import { ResultadosComponent } from './resultados.component';

describe('ResultadosComponent', () => {
  let fixture: ComponentFixture<ResultadosComponent>;
  let api: jasmine.SpyObj<ResultadosService>;
  const formulario = {
    resultadoId: 'r-1',
    ordenTrabajoId: 'ot-1',
    otAnalisisId: 'a-1',
    numeroOrden: '2026-1',
    muestra: { id: 'm-1', nombre: 'Muestra de prueba' },
    analisis: { id: 'x-1', codigo: 'ANA-1', descripcion: 'Humedad' },
    estado: 'enProceso' as const,
    tipoCaptura: 'formula' as const,
    formula: {
      id: 'f-1',
      numeroVersion: 1,
      unidadResultado: '%',
      escalaResultado: 2,
      tipoConfiguracion: 'formula' as const,
    },
    campos: [
      {
        clave: 'masa',
        etiqueta: 'Masa',
        unidad: 'g',
        tipo: 'decimal' as const,
        valor: '',
        requerido: true,
      },
    ],
    correcciones: [],
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<ResultadosService>('ResultadosService', [
      'obtener',
      'guardar',
      'completar',
      'corregir',
    ]);
    api.obtener.and.returnValue(of({ formulario, etag: '"1"' }));
    TestBed.configureTestingModule({
      imports: [ResultadosComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: ResultadosService, useValue: api },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: { get: (clave: string) => (clave === 'ordenId' ? 'ot-1' : 'a-1') },
            },
          },
        },
      ],
    });
    fixture = TestBed.createComponent(ResultadosComponent);
  });

  it('mantiene decimales como texto y bloquea completar si falta un requerido', () => {
    fixture.detectChanges();
    expect(fixture.componentInstance.faltanRequeridos).toBeTrue();
    fixture.componentInstance.valores['masa'] = '0.100';
    expect(fixture.componentInstance.faltanRequeridos).toBeFalse();
    expect(fixture.componentInstance.estadoLegible('enProceso')).toBe('En proceso');
    expect(fixture.componentInstance.estadoLegible('EnviadaAInforme')).toBe('Enviada a informe');
  });

  it('no sobrescribe después de un conflicto 412', () => {
    api.guardar.and.returnValue(throwError(() => ({ status: 412 })));
    fixture.detectChanges();
    fixture.componentInstance.valores['masa'] = '1.00';
    fixture.componentInstance.guardar();
    expect(fixture.componentInstance.conflicto).toBeTrue();
    expect(fixture.componentInstance.error).toContain('Otra persona');
  });

  it('exige motivo y registra una corrección sobre un resultado completado', () => {
    const completado = { ...formulario, estado: 'completado', campos: [{ ...formulario.campos[0], valor: '1.00' }] };
    api.obtener.and.returnValue(of({ formulario: completado, etag: '"2"' }));
    api.corregir.and.returnValue(of({
      formulario: {
        ...completado,
        campos: [{ ...completado.campos[0], valor: '1.10' }],
        correcciones: [{
          id: 'c-1', motivo: 'Lectura verificada',
          corregidoPor: { id: 'u-1', nombre: 'Analista' }, corregidoEn: '2026-10-21T00:00:00Z',
          valoresAnteriores: { masa: '1.00' }, valoresNuevos: { masa: '1.10' },
        }],
      },
      etag: '"3"',
    }));
    fixture.detectChanges();
    fixture.componentInstance.iniciarCorreccion();
    fixture.componentInstance.valores['masa'] = '1.10';
    fixture.componentInstance.motivoCorreccion = 'Lectura verificada';
    fixture.componentInstance.corregir();
    expect(api.corregir).toHaveBeenCalledWith(
      'r-1', 'Lectura verificada', { masa: '1.10' }, '"2"',
      { origen: 'Formula', metodo: undefined },
    );
    expect(fixture.componentInstance.formulario?.correcciones.length).toBe(1);
  });

  it('reconoce Completado de la API y ofrece corregir en lugar de completar otra vez', async () => {
    api.obtener.and.returnValue(of({
      formulario: { ...formulario, estado: 'Completado' },
      etag: '"2"',
    }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.resultadoCompletado).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Corregir resultado');
    expect(fixture.nativeElement.textContent).not.toContain('Completar análisis');
  });

  it('explica el ingreso directo sin presentarlo como cálculo automático', async () => {
    api.obtener.and.returnValue(of({
      formulario: { ...formulario, tipoCaptura: 'directa', formula: null },
      etag: '"2"',
    }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('no usa una fórmula automática');
  });
});
