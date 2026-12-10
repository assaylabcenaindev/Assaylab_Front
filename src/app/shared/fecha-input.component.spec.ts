import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FechaInputComponent } from './fecha-input.component';
import { FechaDocumentalComponent } from './fecha-documental.component';
import { FechaAppPipe } from './fecha-app.pipe';
import { fechaNormalizada } from './fecha-formato';

describe('Selector de fechas sin escritura', () => {
  beforeEach(() => TestBed.configureTestingModule({
    imports: [FechaInputComponent, FechaDocumentalComponent],
    providers: [provideZonelessChangeDetection()],
  }));

  it('abre un diálogo desde un botón, no tiene inputs editables y Delete no borra', () => {
    const fixture = TestBed.createComponent(FechaInputComponent);
    const c = fixture.componentInstance;
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.writeValue('2026-12-11');
    fixture.detectChanges();
    const boton = fixture.nativeElement.querySelector('.fecha-boton') as HTMLButtonElement;
    boton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
    expect(c.valor).toBe('2026-12-11');
    expect(boton.textContent).toContain('11-12-2026');
    expect(fixture.nativeElement.querySelector('input,textarea')).toBeNull();
    boton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('dialog').open).toBeTrue();
    c.elegirDia(15);
    expect(cambio).not.toHaveBeenCalled();
    c.aceptar();
    expect(cambio).toHaveBeenCalledWith('2026-12-15');
    expect(fixture.nativeElement.querySelector('dialog').open).toBeFalse();
  });

  it('solo confirma fecha con hora cuando se han seleccionado hora, minutos y período', () => {
    const c = new FechaInputComponent();
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.conHora = true; c.anio = 2026; c.mes = 9;
    c.elegirDia(23); c.aceptar();
    expect(cambio).not.toHaveBeenCalled();
    c.hora = 1; c.minuto = 5; c.aceptar();
    expect(cambio).not.toHaveBeenCalled();
    c.periodo = 'pm'; c.aceptar();
    expect(cambio).toHaveBeenCalledWith('2026-09-23T13:05');
    expect(c.texto).toBe('23-09-2026 / 01:05 pm');
  });

  it('mes y año no inventa un día ni muestra calendario de días', () => {
    const fixture = TestBed.createComponent(FechaInputComponent);
    const c = fixture.componentInstance;
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio);
    c.soloMes = true; c.anio = 2026; c.mes = 9;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.calendario')).toBeNull();
    c.aceptar();
    expect(cambio).toHaveBeenCalledWith('2026-09');
    expect(c.texto).toBe('09-2026');
  });

  it('cancelar conserva el valor y la apertura no emite cambios', () => {
    const c = new FechaInputComponent();
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio); c.writeValue('2026-02-28');
    c.abrir(); c.elegirDia(15); c.cancelar();
    expect(c.valor).toBe('2026-02-28');
    expect(cambio).not.toHaveBeenCalled();
    c.cambiarMes(3);
    expect(c.diaElegido).toBeNull();
  });

  it('muestra la precisión persistida aunque se esté preparando un cambio de modo', () => {
    const c = new FechaInputComponent();
    c.writeValue('2026-09-23');
    c.soloMes = true;
    expect(c.texto).toBe('23-09-2026');
    c.writeValue('2026-09'); c.soloMes = false; c.conHora = true;
    expect(c.texto).toBe('09-2026');
  });

  it('impide fechas imposibles y respeta febrero bisiesto', () => {
    const c = new FechaInputComponent();
    c.anio = 2026; c.mes = 2; c.elegirDia(29);
    expect(c.diaElegido).toBeNull();
    c.anio = 2028; c.elegirDia(29);
    expect(c.seleccionCompleta).toBeTrue();
    c.cambiarAnio(2027);
    expect(c.seleccionCompleta).toBeFalse();
  });

  it('disabled y soloLectura impiden seleccionar, confirmar y quitar', () => {
    const c = new FechaInputComponent();
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio); c.writeValue('2026-12-11'); c.abrir();
    c.soloLectura = true; c.elegirDia(12); c.aceptar(); c.quitar();
    c.soloLectura = false; c.setDisabledState(true); c.aceptar(); c.quitar();
    expect(cambio).not.toHaveBeenCalled();
    expect(c.valor).toBe('2026-12-11');
  });

  it('permite quitar explícitamente desde el selector, no con teclas de borrado', () => {
    const c = new FechaInputComponent();
    const cambio = jasmine.createSpy();
    c.registerOnChange(cambio); c.writeValue('2026-12-11'); c.quitar();
    expect(cambio).toHaveBeenCalledOnceWith('');
  });

  it('la lista de precisión no ofrece dato documental ni permite capturar texto', () => {
    const fixture = TestBed.createComponent(FechaDocumentalComponent);
    fixture.detectChanges();
    const opciones = Array.from(fixture.nativeElement.querySelectorAll('.fecha-control > select option') as NodeListOf<HTMLOptionElement>);
    expect(opciones.map(o => o.textContent?.trim())).toEqual(['Fecha completa', 'Mes y año', 'Fecha completa + hora']);
    expect(fixture.nativeElement.querySelector('input,textarea')).toBeNull();
  });
});

describe('Presentación única de fechas', () => {
  const pipe = new FechaAppPipe('en-US');
  for (const [valor, esperado] of [
    ['2026-09-23', '23-09-2026'], ['09/2026', '09-2026'], ['2026-09', '09-2026'],
    ['2026-09-23T00:05', '23-09-2026 / 12:05 am'],
    ['2026-09-23T12:00', '23-09-2026 / 12:00 pm'],
    ['2026-09-23T23:59', '23-09-2026 / 11:59 pm'],
  ]) {
    it(`presenta ${valor} sin inventar precisión`, () => expect(pipe.transform(valor, 'hora')).toBe(esperado));
  }
  it('aplica zona de Ecuador a timestamps sin desplazar fechas civiles', () => {
    expect(pipe.transform('2026-12-01T02:30:00Z', 'hora', '-0500')).toBe('30-11-2026 / 09:30 pm');
    expect(pipe.transform('2026-12-01', 'hora', '-0500')).toBe('01-12-2026');
  });
  it('interpreta formatos anteriores y rechaza fechas y horas imposibles', () => {
    expect(fechaNormalizada('23-09-2026 / 01:05 pm')).toBe('2026-09-23T13:05');
    expect(fechaNormalizada('23/09/2026 00:05')).toBe('2026-09-23T00:05');
    for (const valor of ['31-02-2026', '2026-02-30', '2026-13', '23-09-2026 / 00:05 pm', '2026-09-23T25:00'])
      expect(fechaNormalizada(valor)).withContext(valor).toBe('');
  });
});
