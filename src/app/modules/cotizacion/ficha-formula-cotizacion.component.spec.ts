import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormulaCotizacion } from '../../core/services/cotizaciones.service';
import { FichaFormulaCotizacionComponent } from './ficha-formula-cotizacion.component';

describe('Ficha de variante para cotización', () => {
  const base: FormulaCotizacion = {
    id: 'f1', analisisId: 'a1', nombre: 'Humedad sintética', numeroVersion: 3,
    metodoNorma: 'Método sintético', limiteCuantificacion: '0,1 %', unidadResultado: '%',
    soloCotizacion: false, tipoConfiguracion: 'formula', expresion: '(masaInicial-masaFinal)/masaInicial*100', activa: true,
  };
  beforeEach(() => TestBed.configureTestingModule({
    imports: [FichaFormulaCotizacionComponent], providers: [provideZonelessChangeDetection()],
  }));
  function mostrar(formula: FormulaCotizacion): string {
    const f = TestBed.createComponent(FichaFormulaCotizacionComponent);
    f.componentRef.setInput('formula', formula); f.detectChanges();
    return f.nativeElement.textContent;
  }
  it('muestra nombre, versión, tipo, expresión final, método, límite y unidad sin evaluar', () => {
    const t = mostrar(base);
    for (const texto of ['Humedad sintética', 'V3', 'Fórmula calculada', base.expresion!, 'Método sintético', '0,1 %', 'Unidad del resultado']) expect(t).toContain(texto);
  });
  it('distingue captura directa y N/A de una fórmula matemática', () => {
    const t = mostrar({ ...base, tipoConfiguracion: 'resultadoDirecto', expresion: 'resultado', limiteCuantificacion: null });
    expect(t).toContain('Resultado directo'); expect(t).toContain('sin cálculo'); expect(t).toContain('N/A');
    expect(t).not.toContain('Fórmula calculada');
  });
  it('explica TN sin inventar una captura de laboratorio', () => {
    const t = mostrar({ ...base, nombre: 'Tabla Nutricional', tipoConfiguracion: 'resultadoDirecto', soloCotizacion: true, unidadResultado: '' });
    expect(t).toContain('sin captura ni cálculo'); expect(t).toContain('No genera OT'); expect(t).toContain('Sin unidad');
  });
  it('advierte de versiones históricas y métodos faltantes', () => {
    const t = mostrar({ ...base, activa: false, metodoNorma: null });
    expect(t).toContain('Versión histórica'); expect(t).toContain('Falta método'); expect(t).toContain('Sin documentar');
  });
  it('presenta constantes legadas sin confundirlas con cálculo', () => {
    const t = mostrar({ ...base, tipoConfiguracion: 'valorConstante', expresion: '12.5' });
    expect(t).toContain('Valor constante (legado)'); expect(t).toContain('12.5');
  });
});
