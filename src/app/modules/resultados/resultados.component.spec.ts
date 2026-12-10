import { Component, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ResultadosService } from '../../core/services/resultados.service';
import { ResultadosComponent } from './resultados.component';

@Component({ template: '' })
class OrdenPruebaComponent {}

describe('ResultadosComponent', () => {
  it('oculta coordenadas históricas y conserva los símbolos químicos de las etiquetas', () => {
    expect(fixture.componentInstance.etiquetaVisible('Meq blanco (G65)')).toBe('Meq blanco');
    expect(fixture.componentInstance.etiquetaVisible('Peso atómico Sodio (Na)')).toBe('Peso atómico Sodio (Na)');
  });
  let fixture: ComponentFixture<ResultadosComponent>;
  let api: jasmine.SpyObj<ResultadosService>;
  let roles: string[];
  let permisosExtra: string[];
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
    roles = ['ANALISTA'];
    permisosExtra = [];
    api = jasmine.createSpyObj<ResultadosService>('ResultadosService', [
      'obtener',
      'guardar',
      'completar',
      'corregir',
      'previsualizarCorreccion',
    ]);
    api.obtener.and.returnValue(of({ formulario, etag: '"1"' }));
    TestBed.configureTestingModule({
      imports: [ResultadosComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([{ path: 'ordenes-analista', component: OrdenPruebaComponent }]),
        { provide: ResultadosService, useValue: api },
        { provide: AuthService, useValue: {
          getCurrentUser: () => ({ id: 'u-1', roles }),
          tienePermiso: (permiso: string) => permisosExtra.includes(permiso)
            || permiso === 'RESULTADO_REGISTRAR' && roles.some(rol => ['ADMIN', 'DIRECCION_TECNICA', 'ANALISTA'].includes(rol))
            || permiso === 'RESULTADO_CORREGIR' && roles.some(rol => ['ADMIN', 'DIRECCION_TECNICA'].includes(rol)),
        } },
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

  it('desglosa las variables intermedias de carbohidratos en el orden de la versión', async () => {
    api.obtener.and.returnValue(of({
      formulario: {
        ...formulario,
        formula: {
          ...formulario.formula,
          expresion: 'carbohidratos',
          variables: [{ nombre: 'humedad', etiqueta: 'Humedad', unidad: '%' }],
          calculosDerivados: [
            { nombre: 'totalComponentes', etiqueta: 'Total de componentes medidos', unidad: '%', expresion: 'humedad + cenizas', valor: '3.72' },
            { nombre: 'carbohidratos', etiqueta: 'Carbohidratos totales', unidad: '%', expresion: '100 - totalComponentes' },
          ],
        },
      },
      etag: '"1"',
    }));
    fixture.detectChanges();
    await fixture.whenStable();

    const pasos = fixture.nativeElement.querySelectorAll('.formula-steps li');
    expect(pasos.length).toBe(2);
    expect(pasos[0].textContent).toContain('Humedad (valor que ingresa analista) + cenizas');
    expect(pasos[0].textContent).toContain('Valor calculado: 3.72 %');
    expect(pasos[1].textContent).toContain('100 - Total de componentes medidos');
    expect(fixture.nativeElement.textContent).toContain('Resultado final');
  });

  it('no sobrescribe después de un conflicto 412', () => {
    api.guardar.and.returnValue(throwError(() => ({ status: 412 })));
    fixture.detectChanges();
    fixture.componentInstance.valores['masa'] = '1.00';
    fixture.componentInstance.guardar();
    expect(fixture.componentInstance.conflicto).toBeTrue();
    expect(fixture.componentInstance.error).toContain('Otra persona');
  });

  it('previsualiza y exige la revisión antes de registrar una corrección', () => {
    roles = ['DIRECCION_TECNICA'];
    const completado = { ...formulario, estado: 'completado', campos: [{ ...formulario.campos[0], valor: '1.00' }] };
    api.obtener.and.returnValue(of({ formulario: completado, etag: '"2"' }));
    api.previsualizarCorreccion.and.returnValue(of({ valor: '1.10', unidad: '%' }));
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
    expect(api.corregir).not.toHaveBeenCalled();
    fixture.componentInstance.previsualizarCorreccion();
    expect(api.previsualizarCorreccion).toHaveBeenCalledWith('r-1', { masa: '1.10' }, '"2"');
    fixture.componentInstance.revisarCorreccion();
    expect(fixture.componentInstance.confirmarCorreccion).toBeTrue();
    expect(api.corregir).not.toHaveBeenCalled();
    fixture.componentInstance.corregir();
    expect(api.corregir).toHaveBeenCalledWith(
      'r-1', 'Lectura verificada', { masa: '1.10' }, '"2"',
      { origen: 'Formula', metodo: undefined, operador: null, incertidumbre: null, simbolo: '{resultado}' },
    );
    expect(fixture.componentInstance.formulario?.correcciones.length).toBe(1);
  });

  it('muestra el resumen al analista sin ofrecerle corregir', async () => {
    api.obtener.and.returnValue(of({
      formulario: { ...formulario, estado: 'Completado', completadoPor: { id: 'u-2', nombre: 'Otro analista' } },
      etag: '"2"',
    }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.resultadoCompletado).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Análisis completado');
    expect(fixture.nativeElement.textContent).not.toContain('Corregir resultado');
    expect(fixture.nativeElement.textContent).not.toContain('Completar análisis');
    fixture.componentInstance.iniciarCorreccion();
    expect(fixture.componentInstance.modoCorreccion).toBeFalse();
  });

  it('deja corregir al analista que completó el resultado y conserva el motivo', async () => {
    api.obtener.and.returnValue(of({
      formulario: { ...formulario, estado: 'Completado', completadoPor: { id: 'u-1', nombre: 'Analista Uno' }, correccionPermitida: true },
      etag: '"2"',
    }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.puedeCorregir).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Corregir resultado');
    fixture.componentInstance.iniciarCorreccion();
    expect(fixture.componentInstance.modoCorreccion).toBeTrue();
  });

  it('bloquea nuevas correcciones después de enviar la orden al informe', async () => {
    api.obtener.and.returnValue(of({
      formulario: { ...formulario, estado: 'Completado', completadoPor: { id: 'u-1', nombre: 'Analista Uno' }, correccionPermitida: false },
      etag: '"2"',
    }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.puedeCorregir).toBeFalse();
    expect(fixture.nativeElement.textContent).not.toContain('Corregir resultado');
  });

  it('respeta el permiso efectivo de corrección de un rol personalizado sin exigir un nombre institucional', () => {
    roles = ['ROL_REVISOR_TECNICO'];
    permisosExtra = ['RESULTADO_CORREGIR'];
    api.obtener.and.returnValue(of({
      formulario: { ...formulario, estado: 'Completado', completadoPor: { id: 'u-2', nombre: 'Otra persona' }, correccionPermitida: true },
      etag: '"2"',
    }));
    fixture.detectChanges();
    expect(fixture.componentInstance.puedeCorregir).toBeTrue();
    permisosExtra = [];
    expect(fixture.componentInstance.puedeCorregir).toBeFalse();
  });

  it('regresa a la misma orden tras completar el análisis', () => {
    const router = TestBed.inject(Router);
    const navegar = spyOn(router, 'navigate').and.resolveTo(true);
    api.completar.and.returnValue(of({ formulario: { ...formulario, estado: 'Completado' }, etag: '"3"' }));
    fixture.detectChanges();
    fixture.componentInstance.valores['masa'] = '1.87';
    fixture.componentInstance.confirmarCierre = true;
    fixture.componentInstance.completar();
    expect(navegar).toHaveBeenCalledWith(['/ordenes-analista'], { queryParams: { ordenId: 'ot-1' } });
  });

  it('muestra resultado, método y referencia en el historial de correcciones', async () => {
    api.obtener.and.returnValue(of({ formulario: {
      ...formulario,
      estado: 'Completado',
      resultadoCalculado: { valor: '1.87', unidad: 'g/100 g' },
      presentacion: { origen: 'Formula', metodo: 'Gravimetría', referencia: 'máx: 5,0', simbolo: '{resultado}' },
      completadoPor: { id: 'u-1', nombre: 'Analista Uno' },
      correcciones: [{
        id: 'c-1', motivo: 'Verificación técnica', corregidoPor: { id: 'u-2', nombre: 'Dirección Técnica' },
        corregidoEn: '2026-11-12T20:00:00Z', valoresAnteriores: { masa: '1.80' },
        valoresNuevos: { masa: '1.87' }, valorCalculadoAnterior: '1.80', valorCalculadoNuevo: '1.87',
        presentacionAnterior: { origen: 'Formula', metodo: 'Método previo', referencia: 'máx: 4,0', simbolo: '{resultado}' },
        presentacionNueva: { origen: 'Formula', metodo: 'Gravimetría', referencia: 'máx: 5,0', simbolo: '{resultado}' },
      }],
    }, etag: '"3"' }));
    fixture.detectChanges();
    await fixture.whenStable();
    const texto = fixture.nativeElement.textContent;
    expect(texto).toContain('Analista Uno');
    expect(texto).toContain('Método previo');
    expect(texto).toContain('Gravimetría');
    expect(texto).toContain('máx: 5,0');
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

  it('solicita al analista un valor propio para una variante de resultado directo', async () => {
    api.obtener.and.returnValue(of({
      formulario: {
        ...formulario,
        formula: {
          ...formulario.formula,
          tipoConfiguracion: 'resultadoDirecto' as const,
        },
        campos: [{
          clave: 'resultado', etiqueta: 'Resultado obtenido', unidad: 'mg/kg',
          tipo: 'decimal' as const, valor: '', requerido: true,
        }],
      },
      etag: '"2"',
    }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Ingresa el resultado obtenido en esta orden');
    expect(fixture.nativeElement.textContent).toContain('Guardar avance');
    expect(fixture.componentInstance.valores['resultado']).toBe('');
  });

  it('sincroniza cada tecla del resultado directo y conserva las anotaciones posteriores', () => {
    api.obtener.and.returnValue(of({
      formulario: {
        ...formulario,
        tipoCaptura: 'directa',
        formula: null,
        campos: [{ clave: 'valor', etiqueta: 'Resultado', unidad: 'g/100 g', tipo: 'texto', valor: '', requerido: true }],
      },
      etag: '"2"',
    }));
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    componente.alCambiarValor('valor', '1');
    componente.alCambiarValor('valor', '1,');
    componente.alCambiarValor('valor', '1,87');
    expect(componente.textoInforme).toBe('1,87');
    componente.textoInforme = '1,87 (U: ±0,063)';
    componente.alCambiarValor('valor', '1,88');
    expect(componente.textoInforme).toBe('1,87 (U: ±0,063)');
  });

  it('normaliza exponentes pegados sin perder la coma decimal', () => {
    fixture.detectChanges();
    expect(fixture.componentInstance.normalizarNotacion('1,0x10^3')).toBe('1,0×10³');
    expect(fixture.componentInstance.normalizarNotacion('2.5e-4')).toBe('2.5×10⁻⁴');
    expect(fixture.componentInstance.normalizarNotacion('<= 10')).toBe('≤ 10');
  });

  it('separa operador, marca e incertidumbre de un resultado completo pegado', () => {
    fixture.detectChanges();
    fixture.componentInstance.valores['masa'] = '< 1,0x10^3(10) (U: ± 9,9%)';

    fixture.componentInstance.normalizarValor('masa');

    expect(fixture.componentInstance.valores['masa']).toBe('1,0×10³');
    expect(fixture.componentInstance.presentacion.operador).toBe('<');
    expect(fixture.componentInstance.presentacion.simbolo).toBe('(10)');
    expect(fixture.componentInstance.presentacion.incertidumbre).toBe('± 9,9%');
  });

  it('muestra la fórmula y exige revisar el resultado antes de completar', async () => {
    const calculado = {
      ...formulario,
      formula: { ...formulario.formula, expresion: '(masa / 100) * 100' },
      campos: [{ ...formulario.campos[0], valor: '1.87' }],
      resultadoCalculado: { valor: '1.87', unidad: '%' },
    };
    api.obtener.and.returnValue(of({ formulario: calculado, etag: '"2"' }));
    api.guardar.and.returnValue(of({ formulario: calculado, etag: '"3"' }));
    api.completar.and.returnValue(of({ formulario: { ...calculado, estado: 'Completado' }, etag: '"4"' }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('(Masa / 100) * 100');
    fixture.componentInstance.completar();
    expect(api.completar).not.toHaveBeenCalled();
    fixture.componentInstance.textoInforme = '1.87 (U: ±0,063)';
    fixture.componentInstance.guardar(true);
    expect(fixture.componentInstance.confirmarCierre).toBeTrue();
    expect(api.guardar.calls.mostRecent().args[4]?.simbolo).toBe('{resultado} (U: ±0,063)');
    fixture.componentInstance.completar();
    expect(api.completar).toHaveBeenCalledWith('ot-1', 'a-1', '"3"');
  });
});
