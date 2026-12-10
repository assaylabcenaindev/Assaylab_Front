import { Component, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, ControlValueAccessor, FormsModule, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { FechaDocumentalComponent } from './fecha-documental.component';
import { claveFecha } from './fecha-formato';

@Component({
  selector: 'app-periodo-ensayo',
  standalone: true,
  imports: [CommonModule, FormsModule, FechaDocumentalComponent],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PeriodoEnsayoComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => PeriodoEnsayoComponent), multi: true },
  ],
  template: `
    <div class="periodo">
      <label>Inicio<app-fecha-documental [ngModel]="inicio" (ngModelChange)="actualizar('inicio', $event)"
        [ngModelOptions]="{standalone: true}" [disabled]="disabled" etiqueta="Inicio de ensayos"></app-fecha-documental></label>
      <label>Fin<app-fecha-documental [ngModel]="fin" (ngModelChange)="actualizar('fin', $event)"
        [ngModelOptions]="{standalone: true}" [disabled]="disabled" etiqueta="Fin de ensayos"></app-fecha-documental></label>
    </div>
    <small *ngIf="documental">Período histórico conservado: {{ texto }}. Para cambiarlo, selecciona inicio y fin.</small>
    <small *ngIf="incoherente" role="alert">El fin del ensayo no puede ser anterior al inicio.</small>`,
  styles: [`
    :host { display: block; }
    .periodo { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 1rem; }
    label { display: grid; gap: .4rem; font-size: .85rem; color: #526650; }
    button { background: none; border: 0; padding: .45rem 0; color: #246f24; cursor: pointer; font: inherit; font-size: .8rem; }
    input { width: 100%; box-sizing: border-box; padding: .7rem; font: inherit; border: 1px solid #cbd5ce; border-radius: 10px; }
    small { display: block; color: #b42318; }
    @media(max-width:600px) { .periodo { grid-template-columns: 1fr; } }
  `],
})
export class PeriodoEnsayoComponent implements ControlValueAccessor, Validator {
  inicio = ''; fin = ''; texto = ''; documental = false; disabled = false;
  private onChange: (valor: string) => void = () => {};
  private onTouched = () => {};
  private onValidatorChange = () => {};
  get incoherente(): boolean {
    const inicio = claveFecha(this.inicio); const fin = claveFecha(this.fin);
    const precision = Math.min(inicio.length, fin.length);
    return !this.documental && !!inicio && !!fin && inicio.slice(0, precision) > fin.slice(0, precision);
  }
  validate(_: AbstractControl): ValidationErrors | null { return this.incoherente ? { periodoIncoherente: true } : null; }
  registerOnValidatorChange(fn: () => void): void { this.onValidatorChange = fn; }
  writeValue(valor: string | null): void {
    this.texto = valor ?? '';
    const partes = this.texto.split(/\s+(?:—|al|a)\s+/);
    this.inicio = partes.length === 2 ? partes[0] : this.texto.startsWith('Desde ') ? this.texto.slice(6) : '';
    this.fin = partes.length === 2 ? partes[1] : this.texto.startsWith('Hasta ') ? this.texto.slice(6) : '';
    this.documental = !!this.texto && !this.inicio && !this.fin;
  }
  registerOnChange(fn: (valor: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.disabled = disabled; }
  actualizar(campo: 'inicio' | 'fin', valor: string): void {
    if (this.disabled) return;
    this.documental = false;
    this[campo] = valor;
    this.editarTexto(this.inicio && this.fin ? `${this.inicio} — ${this.fin}`
      : this.inicio ? `Desde ${this.inicio}` : this.fin ? `Hasta ${this.fin}` : '');
  }
  editarTexto(valor: string): void {
    if (!this.disabled) { this.texto = valor; this.onChange(valor); this.onTouched(); this.onValidatorChange(); }
  }
}
