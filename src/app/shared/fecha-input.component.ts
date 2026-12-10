import { CommonModule } from '@angular/common';
import { Component, ElementRef, Input, ViewChild, forwardRef } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { fechaDocumentalAVista, fechaNormalizada, fechaReal } from './fecha-formato';

/** Selector compartido: nunca captura texto libre y solo confirma selecciones completas. */
@Component({
  selector: 'app-fecha-input',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FechaInputComponent), multi: true }],
  template: `
    <button #disparador type="button" class="fecha-boton" (click)="abrir($event)"
      [disabled]="disabled" [attr.aria-disabled]="soloLectura" aria-haspopup="dialog"
      [attr.aria-label]="etiqueta + ': ' + (texto || marcador)">
      <span [class.vacio]="!texto">{{ texto || marcador }}</span>
      <span aria-hidden="true">▦</span>
    </button>
    <dialog #selector [attr.aria-label]="'Seleccionar ' + etiqueta"
      (click)="$event.stopPropagation()" (keydown)="$event.stopPropagation()" (cancel)="cancelar()">
      <header><strong class="app-title">{{ etiqueta }}</strong><button type="button" aria-label="Cerrar selector" (click)="cancelar()">×</button></header>
      <section *ngIf="paso === 'fecha'">
        <p>{{ soloMes ? 'Selecciona el mes y el año' : 'Selecciona la fecha' }}</p>
        <div class="mes-anio">
          <button type="button" aria-label="Mes anterior" (click)="moverMes(-1)" [disabled]="anio === 1900 && mes === 1">‹</button>
          <select aria-label="Mes" [ngModel]="mes" (ngModelChange)="cambiarMes($event)" [ngModelOptions]="{standalone:true}">
            <option *ngFor="let nombre of meses; let i = index" [ngValue]="i + 1">{{ nombre }}</option>
          </select>
          <select aria-label="Año" [ngModel]="anio" (ngModelChange)="cambiarAnio($event)" [ngModelOptions]="{standalone:true}">
            <option *ngFor="let valor of anios" [ngValue]="valor">{{ valor }}</option>
          </select>
          <button type="button" aria-label="Mes siguiente" (click)="moverMes(1)" [disabled]="anio === 2200 && mes === 12">›</button>
        </div>
        <div class="calendario" *ngIf="!soloMes">
          <span *ngFor="let nombre of diasSemana" class="dia-semana">{{ nombre }}</span>
          <ng-container *ngFor="let dia of dias">
            <span *ngIf="!dia"></span>
            <button *ngIf="dia" type="button" [class.elegido]="dia === diaElegido"
              [attr.aria-pressed]="dia === diaElegido"
              [attr.aria-label]="dia + '-' + mes + '-' + anio" (click)="elegirDia(dia)">{{ dia }}</button>
          </ng-container>
        </div>
      </section>
      <section *ngIf="paso === 'hora'">
        <p>Fecha: {{ fechaBorrador }} · Selecciona la hora</p>
        <div class="hora">
          <label>Hora<select aria-label="Hora" [(ngModel)]="hora" [ngModelOptions]="{standalone:true}">
            <option [ngValue]="null" disabled>HH</option>
            <option *ngFor="let valor of horas" [ngValue]="valor">{{ dos(valor) }}</option>
          </select></label>
          <span>:</span>
          <label>Minutos<select aria-label="Minutos" [(ngModel)]="minuto" [ngModelOptions]="{standalone:true}">
            <option [ngValue]="null" disabled>mm</option>
            <option *ngFor="let valor of minutos" [ngValue]="valor">{{ dos(valor) }}</option>
          </select></label>
          <label>Período<select aria-label="am o pm" [(ngModel)]="periodo" [ngModelOptions]="{standalone:true}">
            <option [ngValue]="null" disabled>am/pm</option>
            <option value="am">am</option><option value="pm">pm</option>
          </select></label>
        </div>
        <button type="button" class="secundario" (click)="paso = 'fecha'">Cambiar fecha</button>
      </section>
      <footer>
        <button type="button" class="secundario" (click)="cancelar()">Cancelar</button>
        <button *ngIf="conHora && !soloMes && paso === 'fecha'" type="button" class="primario"
          [disabled]="!diaElegido" (click)="paso = 'hora'">Seleccionar hora</button>
        <button *ngIf="!conHora || soloMes || paso === 'hora'" type="button" class="primario"
          [disabled]="!seleccionCompleta" (click)="aceptar()">Usar {{ soloMes ? 'mes y año' : 'fecha' }}</button>
      </footer>
      <button *ngIf="valor" type="button" class="quitar" (click)="quitar()">Quitar fecha</button>
    </dialog>`,
  styleUrl: './fecha-input.component.css',
})
export class FechaInputComponent implements ControlValueAccessor {
  @Input() conHora = false;
  @Input() soloMes = false;
  @Input() etiqueta = 'Fecha';
  @Input() soloLectura = false;
  @ViewChild('selector') selector?: ElementRef<HTMLDialogElement>;
  @ViewChild('disparador') disparador?: ElementRef<HTMLButtonElement>;
  valor = '';
  disabled = false;
  paso: 'fecha' | 'hora' = 'fecha';
  anio = new Date().getFullYear();
  mes = new Date().getMonth() + 1;
  diaElegido: number | null = null;
  hora: number | null = null;
  minuto: number | null = null;
  periodo: 'am' | 'pm' | null = null;
  readonly meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  readonly diasSemana = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
  readonly anios = Array.from({ length: 301 }, (_, i) => 1900 + i);
  readonly horas = Array.from({ length: 12 }, (_, i) => i + 1);
  readonly minutos = Array.from({ length: 60 }, (_, i) => i);
  readonly dos = (valor: number) => String(valor).padStart(2, '0');
  private onChange: (valor: string) => void = () => {};
  private onTouched = () => {};

  get marcador(): string { return this.soloMes ? 'MM-YYYY' : this.conHora ? 'DD-MM-YYYY / hh:mm am/pm' : 'DD-MM-YYYY'; }
  get texto(): string {
    return fechaDocumentalAVista(this.valor, this.valor.includes('T')) || this.valor;
  }
  get fechaBorrador(): string { return `${this.dos(this.diaElegido ?? 1)}-${this.dos(this.mes)}-${this.anio}`; }
  get dias(): (number | null)[] {
    const vacios = (new Date(this.anio, this.mes - 1, 1).getDay() + 6) % 7;
    return [...Array<null>(vacios).fill(null), ...Array.from({ length: new Date(this.anio, this.mes, 0).getDate() }, (_, i) => i + 1)];
  }
  get seleccionCompleta(): boolean {
    return this.anio >= 1900 && this.anio <= 2200 && this.mes >= 1 && this.mes <= 12
      && (this.soloMes || (fechaReal(this.anio, this.mes, this.diaElegido ?? 0)
        && (!this.conHora || (this.hora !== null && this.hora >= 1 && this.hora <= 12
          && this.minuto !== null && this.minuto >= 0 && this.minuto <= 59 && this.periodo !== null))));
  }
  writeValue(valor: string | null): void { this.valor = fechaNormalizada(valor ?? '') || valor?.trim() || ''; }
  registerOnChange(fn: (valor: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.disabled = disabled; if (disabled) this.cancelar(); }
  abrir(evento?: Event): void {
    evento?.preventDefault();
    if (this.disabled || this.soloLectura) return;
    const partes = /^(\d{4})-(\d{2})(?:-(\d{2}))?(?:T(\d{2}):(\d{2}))?/.exec(this.valor);
    const hoy = new Date();
    this.anio = partes ? Number(partes[1]) : hoy.getFullYear();
    this.mes = partes ? Number(partes[2]) : hoy.getMonth() + 1;
    this.diaElegido = partes?.[3] ? Number(partes[3]) : null;
    const hora = partes?.[4] === undefined ? null : Number(partes[4]);
    this.hora = hora === null ? null : hora % 12 || 12;
    this.minuto = partes?.[5] === undefined ? null : Number(partes[5]);
    this.periodo = hora === null ? null : hora >= 12 ? 'pm' : 'am';
    this.paso = 'fecha';
    this.onTouched();
    this.selector?.nativeElement.showModal();
  }
  cambiarMes(mes: number): void { this.mes = mes; this.diaElegido = null; }
  cambiarAnio(anio: number): void { this.anio = anio; this.diaElegido = null; }
  moverMes(salto: number): void {
    const fecha = new Date(this.anio, this.mes - 1 + salto, 1);
    if (fecha.getFullYear() < 1900 || fecha.getFullYear() > 2200) return;
    this.anio = fecha.getFullYear(); this.cambiarMes(fecha.getMonth() + 1);
  }
  elegirDia(dia: number): void { if (fechaReal(this.anio, this.mes, dia)) this.diaElegido = dia; }
  aceptar(): void {
    if (this.disabled || this.soloLectura || !this.seleccionCompleta) return;
    let iso = `${this.anio}-${this.dos(this.mes)}`;
    if (!this.soloMes) iso += `-${this.dos(this.diaElegido!)}`;
    if (this.conHora && !this.soloMes) iso += `T${this.dos(this.hora! % 12 + (this.periodo === 'pm' ? 12 : 0))}:${this.dos(this.minuto!)}`;
    this.valor = iso; this.onChange(iso); this.onTouched(); this.cancelar();
  }
  quitar(): void {
    if (this.disabled || this.soloLectura) return;
    this.valor = ''; this.onChange(''); this.onTouched(); this.cancelar();
  }
  cancelar(): void {
    if (this.selector?.nativeElement.open) { this.selector.nativeElement.close(); this.disparador?.nativeElement.focus(); }
  }
}
