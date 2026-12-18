import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OrganolepticosEditorComponent } from './organolepticos-editor.component';

describe('OrganolepticosEditorComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({
    imports: [OrganolepticosEditorComponent], providers: [provideZonelessChangeDetection()],
  }));

  it('convierte datos existentes en filas sin agregar características no informadas', () => {
    const c = TestBed.createComponent(OrganolepticosEditorComponent).componentInstance;
    c.writeValue({ color: 'Característico', olor: 'Característico', estado: 'Sólido' });
    expect(c.filas.map(f => [f.parametro, f.resultado])).toEqual([
      ['Color', 'Característico'], ['Olor', 'Característico'], ['Estado', 'Sólido'],
    ]);
    expect(c.valido).toBeTrue();
  });

  it('quitar emite un valor vacío explícito para borrar una característica ya persistida', () => {
    const c = TestBed.createComponent(OrganolepticosEditorComponent).componentInstance;
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.writeValue({ color: 'Característico', olor: 'Característico' });
    c.quitar(0);
    expect(cambio.calls.mostRecent().args[0]).toEqual({
      color: '', olor: 'Característico', sabor: '', textura: '', aspecto: '', estado: '', apariencia: '', otros: [],
    });
  });

  it('permite Otro resultado y preserva resultados particulares al reabrir', () => {
    const c = TestBed.createComponent(OrganolepticosEditorComponent).componentInstance;
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.writeValue({ color: 'Ámbar claro' });
    expect(c.filas[0].otroResultado).toBeTrue();
    expect(c.filas[0].resultado).toBe('Ámbar claro');
    c.cambiarResultado(0, '__otro__');
    expect(c.valido).toBeTrue();
    c.editarTexto(0, 'resultado', 'Dorado');
    expect(cambio.calls.mostRecent().args[0].color).toBe('Dorado');
  });

  it('valida filas añadidas incompletas y parámetros repetidos', () => {
    const c = TestBed.createComponent(OrganolepticosEditorComponent).componentInstance;
    c.agregar();
    expect(c.valido).toBeTrue();
    c.cambiarParametro(0, 'Color');
    expect(c.valido).toBeTrue();
    c.agregar();
    c.cambiarParametro(1, 'Color');
    expect(c.valido).toBeFalse();
  });

  it('en informes conserva parámetros personalizados y devuelve el mismo contrato de filas', () => {
    const c = TestBed.createComponent(OrganolepticosEditorComponent).componentInstance;
    c.modo = 'informe';
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.writeValue([{ parametro: 'Consistencia', resultado: 'Espesa' }]);
    expect(c.filas[0].otroParametro).toBeTrue();
    c.editarTexto(0, 'resultado', 'Fluida');
    expect(cambio).toHaveBeenCalledWith([{ parametro: 'Consistencia', resultado: 'Fluida' }]);
  });

  it('ofrece Otro en parámetros de muestra y muestra el campo para escribirlo', async () => {
    const fixture = TestBed.createComponent(OrganolepticosEditorComponent);
    const c = fixture.componentInstance;
    c.agregar();
    fixture.detectChanges();
    await fixture.whenStable();
    const selector = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    expect([...selector.options].some(o => o.value === '__otro__' && o.textContent === 'Otro (escribir)')).toBeTrue();
    selector.value = '__otro__';
    selector.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Parámetro (otro)');
    expect(fixture.nativeElement.querySelector('textarea[maxlength="100"]')).not.toBeNull();
    expect(c.valido).toBeFalse();
  });

  it('guarda y reabre varios parámetros personalizados de muestra junto con los conocidos', () => {
    const c = TestBed.createComponent(OrganolepticosEditorComponent).componentInstance;
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.writeValue({ color: 'Ámbar' });
    for (const [parametro, resultado] of [['Consistencia', 'Espesa'], ['Brillo', 'Mate']]) {
      c.agregar();
      const i = c.filas.length - 1;
      c.cambiarParametro(i, '__otro__');
      c.editarTexto(i, 'parametro', parametro);
      c.cambiarResultado(i, '__otro__');
      c.editarTexto(i, 'resultado', resultado);
    }
    const guardado = cambio.calls.mostRecent().args[0];
    expect(guardado.color).toBe('Ámbar');
    expect(guardado.otros).toEqual([
      { parametro: 'Consistencia', resultado: 'Espesa' }, { parametro: 'Brillo', resultado: 'Mate' },
    ]);
    const reabierto = TestBed.createComponent(OrganolepticosEditorComponent).componentInstance;
    reabierto.writeValue(guardado);
    expect(reabierto.filas.map(f => [f.parametro, f.resultado])).toEqual([
      ['Color', 'Ámbar'], ['Consistencia', 'Espesa'], ['Brillo', 'Mate'],
    ]);
    expect(reabierto.filas[1].otroParametro).toBeTrue();
    expect(reabierto.valido).toBeTrue();
    reabierto.registerOnChange(cambio);
    reabierto.quitar(2);
    reabierto.quitar(1);
    expect(cambio.calls.mostRecent().args[0].otros).toEqual([]);
    expect(guardado.otros.length).toBe(2);
  });

  it('admite más de siete filas sin exceder treinta y rechaza duplicados o texto excesivo', () => {
    const c = TestBed.createComponent(OrganolepticosEditorComponent).componentInstance;
    c.writeValue({ color: 'Ámbar', otros: [
      { parametro: ' color ', resultado: 'Dorado' },
    ] });
    expect(c.valido).toBeFalse();
    c.writeValue({ otros: Array.from({ length: 30 }, (_, i) => ({ parametro: `Rasgo ${i}`, resultado: 'Observado' })) });
    expect(c.valido).toBeTrue();
    c.agregar();
    expect(c.filas.length).toBe(30);
    c.editarTexto(0, 'parametro', 'a'.repeat(101));
    expect(c.valido).toBeFalse();
    c.editarTexto(0, 'parametro', 'Rasgo');
    expect(c.valido).toBeTrue();
    c.modo = 'informe';
    c.editarTexto(0, 'resultado', 'a'.repeat(201));
    expect(c.valido).toBeFalse();
  });

  it('en solo lectura impide agregar, quitar o modificar', () => {
    const c = TestBed.createComponent(OrganolepticosEditorComponent).componentInstance;
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.writeValue({ estado: 'Sólido' });
    c.setDisabledState(true);
    c.agregar();
    c.quitar(0);
    c.cambiarResultado(0, 'Líquido');
    expect(c.filas[0].resultado).toBe('Sólido');
    expect(cambio).not.toHaveBeenCalled();
  });
  it('en OT permite avance incompleto y emite resultados con el contrato de muestra', () => {
    const c = TestBed.createComponent(OrganolepticosEditorComponent).componentInstance;
    c.modo = 'trabajo';
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.writeValue({ otros: [{ parametro: 'Color', resultado: '' }, { parametro: 'Consistencia', resultado: '' }] });
    expect(c.valido).toBeTrue();
    expect(c.filas[0].otroResultado).toBeFalse();
    c.agregar();
    c.quitar(0);
    c.cambiarParametro(0, 'Olor');
    expect(c.filas.map(f => f.parametro)).toEqual(['Color', 'Consistencia']);
    expect(cambio).not.toHaveBeenCalled();
    c.cambiarResultado(0, 'Característico');
    expect(cambio.calls.mostRecent().args[0].color).toBe('Característico');
    expect(cambio.calls.mostRecent().args[0].otros).toEqual([{ parametro: 'Consistencia', resultado: '' }]);
    c.modo = 'informe';
    expect(c.valido).toBeFalse();
  });
});
