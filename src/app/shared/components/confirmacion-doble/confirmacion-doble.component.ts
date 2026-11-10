import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-confirmacion-doble',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './confirmacion-doble.component.html',
  styleUrl: './confirmacion-doble.component.css',
})
export class ConfirmacionDobleComponent implements OnChanges {
  @Input() abierto = false;
  @Input() titulo = 'Confirmar retiro';
  @Input() elemento = '';
  @Input() detalle = '';
  @Input() palabra = 'RETIRAR';
  @Input() accionFinal = 'Sí, retirar';
  @Input() proteccionTitulo = 'El historial no se elimina.';
  @Input() proteccionDetalle = 'Los documentos y registros ya generados conservarán sus datos originales.';
  @Input() confirmacionDetalle = 'Esta confirmación evita retiros accidentales. La acción impedirá utilizar el elemento en procesos nuevos.';
  @Input() ocupado = false;
  @Output() cancelado = new EventEmitter<void>();
  @Output() confirmado = new EventEmitter<void>();

  paso: 1 | 2 = 1;
  textoConfirmacion = '';

  ngOnChanges(cambios: SimpleChanges): void {
    if (cambios['abierto']?.currentValue === true) {
      this.paso = 1;
      this.textoConfirmacion = '';
    }
  }

  continuar(): void { this.paso = 2; }
  volver(): void { this.paso = 1; this.textoConfirmacion = ''; }
  cancelar(): void { if (!this.ocupado) this.cancelado.emit(); }
  actualizarTexto(evento: Event): void { this.textoConfirmacion = (evento.target as HTMLInputElement).value; }
  confirmar(): void {
    if (!this.ocupado && this.coincide) this.confirmado.emit();
  }

  get coincide(): boolean {
    return this.textoConfirmacion.trim().toLocaleUpperCase() === this.palabra.toLocaleUpperCase();
  }
}
