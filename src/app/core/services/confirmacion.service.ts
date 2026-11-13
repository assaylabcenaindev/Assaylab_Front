import { Injectable, signal } from '@angular/core';

export type TonoConfirmacion = 'normal' | 'peligro';

export interface OpcionesConfirmacion {
  titulo: string;
  mensaje: string;
  detalle?: string;
  textoConfirmar?: string;
  textoCancelar?: string;
  tono?: TonoConfirmacion;
}

interface ConfirmacionEnCola {
  opciones: Required<Pick<OpcionesConfirmacion, 'titulo' | 'mensaje' | 'textoConfirmar' | 'textoCancelar' | 'tono'>> & Pick<OpcionesConfirmacion, 'detalle'>;
  resolver: (aceptada: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class ConfirmacionService {
  private readonly pendiente = signal<ConfirmacionEnCola['opciones'] | null>(null);
  private readonly cola: ConfirmacionEnCola[] = [];
  private activa?: ConfirmacionEnCola;

  readonly actual = this.pendiente.asReadonly();

  confirmar(opciones: OpcionesConfirmacion): Promise<boolean> {
    return new Promise<boolean>((resolver) => {
      this.cola.push({
        opciones: {
          titulo: opciones.titulo,
          mensaje: opciones.mensaje,
          detalle: opciones.detalle,
          textoConfirmar: opciones.textoConfirmar ?? 'Confirmar',
          textoCancelar: opciones.textoCancelar ?? 'Cancelar',
          tono: opciones.tono ?? 'normal',
        },
        resolver,
      });
      this.mostrarSiguiente();
    });
  }

  resolver(aceptada: boolean): void {
    if (!this.activa) return;
    const confirmacion = this.activa;
    this.activa = undefined;
    this.pendiente.set(null);
    confirmacion.resolver(aceptada);
    queueMicrotask(() => this.mostrarSiguiente());
  }

  private mostrarSiguiente(): void {
    if (this.activa || this.cola.length === 0) return;
    this.activa = this.cola.shift();
    this.pendiente.set(this.activa?.opciones ?? null);
  }
}
