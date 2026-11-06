import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConfirmacionDobleComponent } from './confirmacion-doble.component';

describe('ConfirmacionDobleComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({
    imports: [ConfirmacionDobleComponent],
    providers: [provideZonelessChangeDetection()],
  }));

  it('exige avanzar al segundo paso y escribir la palabra exacta', () => {
    const componente = TestBed.createComponent(ConfirmacionDobleComponent).componentInstance;
    const confirmado = jasmine.createSpy('confirmado');
    componente.confirmado.subscribe(confirmado);
    componente.abierto = true;
    componente.continuar();
    componente.confirmar();
    expect(confirmado).not.toHaveBeenCalled();

    componente.textoConfirmacion = 'retirar';
    componente.confirmar();

    expect(componente.paso).toBe(2);
    expect(confirmado).toHaveBeenCalledTimes(1);
  });
});
