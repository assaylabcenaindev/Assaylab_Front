import { FechaDocumentalComponent } from './fecha-documental.component';
import { PeriodoEnsayoComponent } from './periodo-ensayo.component';

describe('Fechas documentales compartidas', () => {
  it('usa calendario sin modificar ni emitir el texto original al abrir', () => {
    const c = new FechaDocumentalComponent();
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.writeValue('06-02-2026');
    expect(c.precision).toBe('exacta');
    expect(c.valor).toBe('2026-02-06');
    expect(cambio).not.toHaveBeenCalled();
    c.cambiar('2026-02-10');
    expect(cambio).toHaveBeenCalledWith('2026-02-10');
  });
  it('conserva meses y datos desconocidos sin inventar un día', () => {
    const c = new FechaDocumentalComponent();
    c.writeValue('09/2026');
    expect(c.precision).toBe('mes');
    expect(c.valor).toBe('2026-09');
    c.writeValue('No consta/No consta');
    expect(c.historico).toBeTrue();
    expect(c.precision).toBe('exacta');
    expect(c.valor).toBe('No consta/No consta');
  });
  it('selecciona fecha y hora y respeta solo lectura', () => {
    const c = new FechaDocumentalComponent();
    c.conHora = true;
    c.writeValue('2026-09-23T12:20');
    expect(c.precision).toBe('hora');
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.setDisabledState(true);
    c.cambiar('2026-10-01T10:00');
    c.cambiarPrecision('mes');
    expect(cambio).not.toHaveBeenCalled();
  });
  it('solo ofrece las tres precisiones y no altera el modelo hasta confirmar una selección', () => {
    const c = new FechaDocumentalComponent();
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.writeValue('2026-09');
    c.cambiarPrecision('hora');
    expect(cambio).not.toHaveBeenCalled();
    expect(c.valor).toBe('2026-09');
    c.cambiar('2026-09-23T13:20');
    expect(cambio).toHaveBeenCalledWith('2026-09-23T13:20');
    c.cambiar('fecha incorrecta');
    expect(c.valor).toBe('2026-09-23T13:20');
  });
  it('separa las fechas del período y conserva un texto histórico no estructurado', () => {
    const c = new PeriodoEnsayoComponent();
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.writeValue('09-02-2026 — 04-03-2026');
    expect(c.documental).toBeFalse();
    expect(c.inicio).toBe('09-02-2026');
    expect(cambio).not.toHaveBeenCalled();
    c.actualizar('fin', '2026-03-05');
    expect(cambio).toHaveBeenCalledWith('09-02-2026 — 2026-03-05');
    c.writeValue('Septiembre de 2026');
    expect(c.documental).toBeTrue();
    expect(c.texto).toBe('Septiembre de 2026');
  });
});
