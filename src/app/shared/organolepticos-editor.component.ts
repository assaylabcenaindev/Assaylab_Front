import { CommonModule } from '@angular/common';
import { Component, Input, forwardRef } from '@angular/core';
import { AbstractControl, ControlValueAccessor, FormsModule, NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors, Validator } from '@angular/forms';
import { EtiquetaInformeComponent } from './etiqueta-informe.component';
import { OrganolepticosEntrada } from '../core/services/solicitudes.service';
import { TextareaModule } from 'primeng/textarea';

export interface FilaOrganoleptica { parametro: string; resultado: string; }
const CAMPOS = {
  color: 'Color', olor: 'Olor', sabor: 'Sabor', textura: 'Textura',
  aspecto: 'Aspecto', estado: 'Estado', apariencia: 'Apariencia',
} as const;
type DatosMuestra = OrganolepticosEntrada;
type FilaEditor = FilaOrganoleptica & { otroParametro?: boolean; otroResultado?: boolean };
type ValorOrganoleptico = DatosMuestra | FilaOrganoleptica[];

@Component({
  selector: 'app-organolepticos-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, EtiquetaInformeComponent, TextareaModule],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OrganolepticosEditorComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => OrganolepticosEditorComponent), multi: true },
  ],
  template: `
    <p>{{ modo !== 'muestra' ? 'Registra el resultado observado de los parámetros seleccionados. Puedes guardar el avance antes del cierre técnico.' : 'Selecciona los parámetros organolépticos solicitados; el resultado se registra después en la Orden de trabajo.' }}</p>
    <p *ngIf="modo === 'trabajo' && !filas.length">Esta muestra no tiene parámetros organolépticos solicitados.</p>
    <div class="fila" [class.solo-parametro]="modo === 'muestra'" [class.solo-resultado]="modo === 'trabajo'" *ngFor="let fila of filas; let i = index">
      <div *ngIf="modo !== 'trabajo'">
        <label><app-etiqueta-informe campo="parametroOrganoleptico"></app-etiqueta-informe>
          <select [ngModel]="fila.otroParametro ? '__otro__' : fila.parametro"
            (ngModelChange)="cambiarParametro(i, $event)" [ngModelOptions]="{standalone: true}" [disabled]="deshabilitado">
            <option value="">Selecciona un parámetro…</option>
            <option *ngFor="let opcion of opcionesParametro(fila)" [value]="opcion"
              [disabled]="opcion !== fila.parametro && usado(opcion)">{{ opcion }}</option>
            <option value="__otro__">Otro (escribir)</option>
          </select>
        </label>
        <label *ngIf="fila.otroParametro">Parámetro (otro)
          <textarea pTextarea [autoResize]="true" rows="2" [ngModel]="fila.parametro" (ngModelChange)="editarTexto(i, 'parametro', $event)"
            [ngModelOptions]="{standalone: true}" maxlength="100" [disabled]="deshabilitado"></textarea>
        </label>
      </div>
      <div *ngIf="modo !== 'muestra'">
        <label>
          <span *ngIf="modo === 'trabajo'; else etiquetaResultado">{{ fila.parametro }}</span>
          <ng-template #etiquetaResultado><app-etiqueta-informe campo="resultadoOrganoleptico"></app-etiqueta-informe></ng-template>
          <select [ngModel]="fila.otroResultado ? '__otro__' : fila.resultado"
            (ngModelChange)="cambiarResultado(i, $event)" [ngModelOptions]="{standalone: true}" [disabled]="deshabilitado">
            <option value="">Selecciona un resultado…</option>
            <option *ngFor="let opcion of resultados" [value]="opcion">{{ opcion }}</option>
            <option value="__otro__">Otro (escribir)</option>
          </select>
        </label>
        <label *ngIf="fila.otroResultado">Resultado (otro)
          <textarea pTextarea [autoResize]="true" rows="2" [ngModel]="fila.resultado" (ngModelChange)="editarTexto(i, 'resultado', $event)"
            [ngModelOptions]="{standalone: true}" maxlength="200" [disabled]="deshabilitado"></textarea>
        </label>
      </div>
      <button *ngIf="modo !== 'trabajo'" type="button" class="quitar" (click)="quitar(i)" [disabled]="deshabilitado">Quitar</button>
    </div>
    <p class="error" role="status" *ngIf="!valido">{{ modo === 'informe' ? 'Completa parámetro y resultado de cada fila, sin repetir parámetros, o quita la fila que no corresponda.' : 'Completa el parámetro de cada fila, sin repetirlo, o quita la fila que no corresponda.' }}</p>
    <button *ngIf="modo !== 'trabajo'" type="button" (click)="agregar()" [disabled]="deshabilitado || filas.length >= limite">Añadir característica</button>
    <small *ngIf="modo !== 'trabajo'">{{ modo !== 'muestra' ? 'Para una característica diferente, selecciona «Otro (escribir)» e indica su nombre y resultado.' : 'Selecciona el parámetro que se solicita; el resultado se registra en la Orden de trabajo.' }}</small>`,
  styles: [`
    :host { display: block; min-width: 0; }
    p, small { color: #526650; } small { display: block; margin-top: 8px; }
    .fila { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr) auto;
      gap: 14px; align-items: start; margin-bottom: 14px; }
    .fila.solo-resultado { grid-template-columns: minmax(0,1fr); }
    .fila.solo-parametro { grid-template-columns: minmax(0,1fr) auto; }
    .fila > div, label { min-width: 0; }
    label { display: grid; gap: 7px; margin-bottom: 8px; font-weight: 600; }
    select, textarea { width: 100%; min-width: 0; box-sizing: border-box; padding: 10px;
      border: 1px solid #b9dfb3; border-radius: 6px; background: white; color: #246f24; font: inherit; }
    textarea { resize: vertical; line-height: 1.5; }
    select:focus-visible, textarea:focus-visible { outline: 2px solid #44ad3340; outline-offset: 1px; border-color: #44ad33; }
    button { padding: 10px 18px; border: 1px solid #44ad33; border-radius: 8px;
      background: white; color: #246f24; font: inherit; cursor: pointer; }
    .quitar { color: #b42318; border-color: #b42318; align-self: center; }
    button:disabled { opacity: .55; cursor: default; } .error { color: #b42318; }
    @media(max-width:600px) { .fila { grid-template-columns: minmax(0,1fr); } }
  `],
})
export class OrganolepticosEditorComponent implements ControlValueAccessor, Validator {
  @Input() modo: 'muestra' | 'trabajo' | 'informe' = 'muestra';
  filas: FilaEditor[] = [];
  deshabilitado = false;
  readonly parametros = Object.values(CAMPOS);
  readonly resultados = ['Característico', 'Característica', 'Blanda', 'Homogéneo', 'Homogénea', 'Sólido', 'Semisólido', 'Líquido'];
  private ultimaEmision?: string;
  private cambiar: (valor: ValorOrganoleptico) => void = () => {};
  private tocar: () => void = () => {};
  private validarCambio: () => void = () => {};
  get limite(): number { return 30; }
  get valido(): boolean {
    const filas = this.modo !== 'informe'
      ? this.filas.filter(f => f.parametro.trim() || f.resultado.trim() || f.otroParametro || f.otroResultado)
      : this.filas;
    const parametros = filas.map(f => f.parametro.trim().toLocaleLowerCase());
    const parametrosOk = filas.length <= this.limite
      && filas.every(f => f.parametro.trim() && f.parametro.trim().length <= 100)
      && new Set(parametros).size === parametros.length;
    if (this.modo === 'muestra') return parametrosOk;
    if (this.modo === 'trabajo') return parametrosOk && filas.every(f => f.resultado.trim().length <= 200);
    return parametrosOk
      && filas.every(f => f.resultado.trim() && f.resultado.trim().length <= 200);
  }
  writeValue(valor: ValorOrganoleptico | null): void {
    if (this.ultimaEmision !== undefined && JSON.stringify(valor) === this.ultimaEmision) return;
    const datos = Array.isArray(valor) ? valor : [...Object.entries(CAMPOS).flatMap(([clave, parametro]) => {
      const resultado = (valor as DatosMuestra | null)?.[clave as keyof DatosMuestra];
      return typeof resultado === 'string' && resultado ? [{ parametro, resultado }] : [];
    }), ...(valor?.otros ?? [])];
    this.filas = datos.map(f => {
      const resultado = f.resultado.trim();
      const conocido = this.resultados.find(opcion => opcion.toLocaleLowerCase('es') === resultado.toLocaleLowerCase('es'));
      return { parametro: f.parametro, resultado: conocido ?? resultado,
        otroParametro: !this.parametros.includes(f.parametro as typeof this.parametros[number]),
        otroResultado: !!resultado && !conocido };
    });
    this.ultimaEmision = undefined;
  }
  registerOnChange(fn: (valor: ValorOrganoleptico) => void): void { this.cambiar = fn; }
  registerOnTouched(fn: () => void): void { this.tocar = fn; }
  setDisabledState(valor: boolean): void { this.deshabilitado = valor; }
  registerOnValidatorChange(fn: () => void): void { this.validarCambio = fn; }
  validate(_: AbstractControl): ValidationErrors | null { return this.valido ? null : { organolepticosIncompletos: true }; }
  opcionesParametro(fila: FilaEditor): string[] {
    return fila.parametro && !fila.otroParametro && !this.parametros.includes(fila.parametro as typeof this.parametros[number])
      ? [...this.parametros, fila.parametro] : this.parametros;
  }
  usado(parametro: string): boolean { return this.filas.some(f => f.parametro === parametro); }
  agregar(): void {
    if (this.deshabilitado || this.modo === 'trabajo' || this.filas.length >= this.limite) return;
    this.filas.push({ parametro: '', resultado: '' }); this.emitir();
  }
  quitar(i: number): void { if (!this.deshabilitado && this.modo !== 'trabajo') { this.filas.splice(i, 1); this.emitir(); } }
  cambiarParametro(i: number, valor: string): void {
    if (this.deshabilitado || this.modo === 'trabajo') return;
    this.filas[i].otroParametro = valor === '__otro__';
    this.filas[i].parametro = valor === '__otro__' ? '' : valor;
    this.emitir();
  }
  cambiarResultado(i: number, valor: string): void {
    if (this.deshabilitado) return;
    this.filas[i].otroResultado = valor === '__otro__';
    this.filas[i].resultado = valor === '__otro__' ? '' : valor;
    this.emitir();
  }
  editarTexto(i: number, campo: keyof FilaOrganoleptica, valor: string): void {
    if (!this.deshabilitado && (this.modo !== 'trabajo' || campo === 'resultado')) { this.filas[i][campo] = valor; this.emitir(); }
  }
  private emitir(): void {
    let valor: ValorOrganoleptico;
    if (this.modo === 'informe') valor = this.filas.map(f => ({ parametro: f.parametro, resultado: f.resultado }));
    else {
      const normalizar = (texto: string) => texto.trim().toLocaleLowerCase();
      const seleccionadas = this.filas.filter(f => f.parametro.trim());
      const conocidos: Record<string, string> = {};
      const otros: FilaOrganoleptica[] = [];
      seleccionadas.forEach(f => {
        const clave = Object.entries(CAMPOS)
          .find(([, parametro]) => normalizar(parametro) === normalizar(f.parametro))?.[0];
        if (clave && f.resultado.trim()) conocidos[clave] = f.resultado.trim();
        else otros.push({ parametro: f.parametro.trim(), resultado: f.resultado.trim() });
      });
      valor = {
        ...Object.fromEntries(Object.keys(CAMPOS).map(clave => [clave, conocidos[clave] ?? ''])),
        otros,
      };
    }
    this.ultimaEmision = JSON.stringify(valor);
    this.cambiar(valor); this.tocar(); this.validarCambio();
  }
}
