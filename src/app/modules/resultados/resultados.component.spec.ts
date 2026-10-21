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
    muestra: { id: 'm-1', nombre: 'Muestra sintética' },
    analisis: { id: 'x-1', codigo: 'ANA-1', descripcion: 'Humedad' },
    estado: 'enProceso' as const,
    tipoCaptura: 'formula' as const,
    formula: {
      id: 'f-1',
      numeroVersion: 1,
      unidadResultado: '%',
      escalaResultado: 2,
      esPrototipo: true,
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
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<ResultadosService>('ResultadosService', [
      'obtener',
      'guardar',
      'completar',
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
  });

  it('no sobrescribe después de un conflicto 412', () => {
    api.guardar.and.returnValue(throwError(() => ({ status: 412 })));
    fixture.detectChanges();
    fixture.componentInstance.valores['masa'] = '1.00';
    fixture.componentInstance.guardar();
    expect(fixture.componentInstance.conflicto).toBeTrue();
    expect(fixture.componentInstance.error).toContain('Otra persona');
  });
});
