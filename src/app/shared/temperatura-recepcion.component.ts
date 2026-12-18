import { Component, EventEmitter, Input, Output } from '@angular/core';

const OPCIONES = ['Ambiente', 'Refrigeración', 'Congelación'] as const;
const OTRO = '__otro__';

@Component({
  selector: 'app-temperatura-recepcion',
  standalone: true,
  template: `
    <select aria-label="Temperatura de recepción" [disabled]="disabled" (change)="seleccionar($any($event.target).value)">
      <option value="" [selected]="seleccion === ''">Selecciona una condición…</option>
      @for (opcion of opciones; track opcion) {
        <option [value]="opcion" [selected]="seleccion === opcion">{{ opcion }}</option>
      }
      <option [value]="otro" [selected]="seleccion === otro">Otra condición o valor medido (escribir)</option>
    </select>
    @if (seleccion === otro) {
      <label>Temperatura medida u otra condición
        <input type="text" [value]="personalizada" [disabled]="disabled" maxlength="100"
          placeholder="Ej. 8 °C" (input)="escribir($any($event.target).value)">
      </label>
    }
  `,
  styles: [`
    :host, label { display: grid; gap: .4rem; min-width: 0; }
    input, select { width: 100%; box-sizing: border-box; padding: .75rem;
      border: 1px solid #cbd5ce; border-radius: 10px; background: white; font: inherit; }
  `],
})
export class TemperaturaRecepcionComponent {
  @Input() disabled = false;
  @Output() readonly valorChange = new EventEmitter<string>();
  readonly opciones = OPCIONES;
  readonly otro = OTRO;
  seleccion = '';
  personalizada = '';

  @Input() set valor(valor: string | null | undefined) {
    if ((valor ?? '') === this.valorActual()) return;
    const texto = valor?.trim() ?? '';
    const conocida = OPCIONES.find(opcion => opcion.toLocaleLowerCase('es') === texto.toLocaleLowerCase('es'));
    this.seleccion = conocida ?? (texto ? OTRO : '');
    this.personalizada = conocida ? '' : texto;
  }

  seleccionar(valor: string): void {
    this.seleccion = valor;
    this.valorChange.emit(this.valorActual());
  }

  escribir(valor: string): void {
    this.personalizada = valor;
    this.valorChange.emit(valor);
  }

  private valorActual(): string { return this.seleccion === OTRO ? this.personalizada : this.seleccion; }
}
