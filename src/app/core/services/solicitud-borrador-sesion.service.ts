import { Injectable } from '@angular/core';

export interface BorradorSolicitudSesion<T = unknown> {
  version: 1 | 2;
  pasoActual: number;
  indiceMuestraAnalisis: number;
  formulario: T;
}

@Injectable({ providedIn: 'root' })
export class SolicitudBorradorSesionService {
  private borrador?: BorradorSolicitudSesion;

  guardar<T>(borrador: BorradorSolicitudSesion<T>): void {
    this.borrador = this.copiar(borrador);
  }

  obtener<T>(): BorradorSolicitudSesion<T> | undefined {
    return this.borrador ? this.copiar(this.borrador) as BorradorSolicitudSesion<T> : undefined;
  }

  limpiar(): void {
    this.borrador = undefined;
  }

  private copiar<T>(valor: T): T {
    return JSON.parse(JSON.stringify(valor)) as T;
  }
}
