import { Component, Input, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { FechaInputComponent } from './fecha-input.component';
import { fechaNormalizada, fechaVistaAIso } from './fecha-formato';

export function fechaIso(valor: string): string {
  const normalizada = fechaNormalizada(valor);
  return /^\d{4}-\d{2}-\d{2}$/.test(normalizada) ? normalizada : fechaVistaAIso(valor);
}

type PrecisionFecha = 'exacta' | 'mes' | 'hora';
@Component({
  selector: 'app-fecha-documental',
  standalone: true,
  imports: [CommonModule, FormsModule, FechaInputComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FechaDocumentalComponent), multi: true }],
  template: `
    <div class="fecha-control">
      <select [ngModel]="precision" (ngModelChange)="cambiarPrecision($event)"
        [ngModelOptions]="{standalone:true}" [disabled]="disabled" [attr.aria-label]="'Precisión de ' + etiqueta">
        <option value="exacta">Fecha completa</option>
        <option value="mes">Mes y año</option>
        <option value="hora">Fecha completa + hora</option>
      </select>
      <app-fecha-input [ngModel]="valor" (ngModelChange)="cambiar($event)" [ngModelOptions]="{standalone:true}"
        [soloMes]="precision === 'mes'" [conHora]="precision === 'hora'" [etiqueta]="etiqueta"
        [disabled]="disabled"></app-fecha-input>
    </div>
    <small *ngIf="historico">Dato histórico conservado sin modificar. Para cambiarlo, selecciona una fecha.</small>`,
  styles: [`
    :host { display: block; min-width: 0; }
    .fecha-control { display: flex; flex-wrap: wrap; gap: .5rem; }
    select { flex: 1 1 170px; background: #f6faf5; border: 1px solid #cbd5ce; border-radius: 10px;
      color: #526650; min-height: 46px; box-sizing: border-box; font: inherit; font-size: .82rem;
      padding: .65rem .75rem; min-width: 0; width: 100%; }
    app-fecha-input { flex: 2 1 200px; }
    small { display: block; font-size: .78rem; color: #647065; font-weight: 400; margin-top: .4rem; }
    :disabled { background: #f2f4f2; }
  `],
})
export class FechaDocumentalComponent implements ControlValueAccessor {
  @Input() conHora = false;
  @Input() etiqueta = 'Fecha';
  precision: PrecisionFecha = 'exacta';
  valor = '';
  historico = false;
  disabled = false;
  private onChange: (valor: string) => void = () => {};
  private onTouched = () => {};
  writeValue(valor: string | null): void {
    const texto = valor?.trim() ?? '';
    const iso = fechaNormalizada(texto);
    this.historico = !!texto && !iso;
    this.valor = iso || texto;
    this.precision = /^\d{4}-\d{2}$/.test(iso) ? 'mes'
      : iso.includes('T') || (!texto && this.conHora) ? 'hora' : 'exacta';
  }
  registerOnChange(fn: (valor: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.disabled = disabled; }
  cambiarPrecision(precision: PrecisionFecha): void {
    if (this.disabled || !['exacta', 'mes', 'hora'].includes(precision)) return;
    if (precision === this.precision) return;
    this.precision = precision;
    // No inventar día ni hora ni borrar el histórico por cambiar el selector.
    // El modelo solo cambia al confirmar el calendario.
    this.onTouched();
  }
  cambiar(valor: string): void {
    if (this.disabled) return;
    const iso = fechaNormalizada(valor);
    if (valor && !iso) return;
    this.valor = iso; this.historico = false; this.onChange(iso); this.onTouched();
  }
}
