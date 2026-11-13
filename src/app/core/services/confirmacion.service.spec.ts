import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConfirmacionService } from './confirmacion.service';

describe('ConfirmacionService', () => {
  let servicio: ConfirmacionService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    servicio = TestBed.inject(ConfirmacionService);
  });

  it('muestra opciones de AssayLab y devuelve la decisión elegida', async () => {
    const resultado = servicio.confirmar({
      titulo: 'Enviar solicitud',
      mensaje: '¿Deseas continuar?',
      textoConfirmar: 'Enviar',
    });

    expect(servicio.actual()?.titulo).toBe('Enviar solicitud');
    expect(servicio.actual()?.textoCancelar).toBe('Cancelar');
    servicio.resolver(true);

    await expectAsync(resultado).toBeResolvedTo(true);
  });

  it('atiende confirmaciones simultáneas en orden sin reemplazar el diálogo activo', async () => {
    const primera = servicio.confirmar({ titulo: 'Primera', mensaje: 'Uno' });
    const segunda = servicio.confirmar({ titulo: 'Segunda', mensaje: 'Dos', tono: 'peligro' });

    expect(servicio.actual()?.titulo).toBe('Primera');
    servicio.resolver(false);
    await primera;
    await Promise.resolve();
    expect(servicio.actual()?.titulo).toBe('Segunda');
    expect(servicio.actual()?.tono).toBe('peligro');

    servicio.resolver(true);
    await expectAsync(segunda).toBeResolvedTo(true);
  });
});
