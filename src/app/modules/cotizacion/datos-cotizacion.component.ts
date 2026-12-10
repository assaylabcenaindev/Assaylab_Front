import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import { CotizacionesService, DatosCotizacionRespuesta, DatosDocumentoCotizacion } from '../../core/services/cotizaciones.service';

@Component({
  selector: 'app-datos-cotizacion', standalone: true, imports: [CommonModule, FormsModule],
  template: `<section class="editor" aria-labelledby="datos-cotizacion-titulo">
    <header><div><p class="eyebrow">Verificación documental</p><h2 id="datos-cotizacion-titulo">Completar datos de la cotización</h2>
    <p>Los campos vacíos se omiten en el PDF. Los cambios no reescriben documentos emitidos.</p></div>
    <button type="button" (click)="pedirCerrar()" [disabled]="guardando">Cerrar datos</button></header>
    <p *ngIf="cargando" role="status">Consultando datos y versión de la solicitud…</p>
    <p *ngIf="error" class="error" role="alert">{{error}}</p>
    <form *ngIf="respuesta" (ngSubmit)="guardar()">
      <p><strong>OFERTA DE SERVICIOS N° {{respuesta.numeroDocumento}}</strong> · Numeración compartida del expediente</p>
      <fieldset [disabled]="guardando || !respuesta.editable">
        <legend>Destinatario y contacto de la solicitud de análisis</legend>
        <div class="grid">
          <label>Título / razón social <input name="titulo" [(ngModel)]="datos.titulo" required maxlength="250"></label>
          <label>Atención a / Destinatario <input name="destinatario" [(ngModel)]="datos.destinatario" maxlength="250"></label>
          <label>Correo del informe <input type="email" name="email" [(ngModel)]="datos.email" maxlength="250"></label>
          <label>Teléfono <input type="tel" name="telefono" [(ngModel)]="datos.telefono" maxlength="50"></label>
        </div>
        <label *ngFor="let campo of campos">{{campo.nombre}}
          <textarea [name]="campo.clave" [(ngModel)]="datos[campo.clave]" [maxlength]="campo.maximo" rows="3"></textarea>
        </label>
        <label class="toggle" *ngIf="respuesta.puedeSincronizarSolicitud && auth.tienePermiso('SOLICITUD_EDITAR')">
          <input type="checkbox" name="sincronizar" [(ngModel)]="sincronizar">Actualizar también título, destinatario, correo y teléfono en esta solicitud
        </label>
        <p class="help">No cambia la cuenta del portal, la facturación, otras solicitudes ni los PDF anteriores. Los informes existentes conservan sus versiones.</p>
        <label>Motivo de la verificación <textarea name="motivo" [(ngModel)]="motivo" required maxlength="1000" rows="2"></textarea></label>
      </fieldset>
      <p *ngIf="!respuesta.editable">Versión emitida de solo lectura. Crea una nueva versión para corregirla.</p>
      <button *ngIf="respuesta.editable" type="submit" [disabled]="guardando || !motivo.trim() || !datos.titulo.trim()">{{guardando ? 'Guardando…' : 'Guardar datos verificados'}}</button>
    </form>
  </section>`,
  styles: [`
    :host{display:block;min-width:0}.editor{padding:clamp(1rem,3vw,1.5rem);margin:1rem 0;background:#fff;border:1px solid #b9dfb3;border-radius:14px;color:#24364b}
    header{display:flex;justify-content:space-between;align-items:start;gap:1rem;flex-wrap:wrap}h2{margin:.3rem 0}.eyebrow{color:#246f24;font-size:.8rem;text-transform:uppercase;font-weight:700}
    fieldset{border:0;padding:0;margin:1rem 0;min-width:0}legend{font-weight:700;margin-bottom:1rem}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
    label{display:grid;gap:.4rem;margin-bottom:1rem}input,textarea{min-width:0;width:100%;padding:.75rem;border:1px solid #aab59a;border-radius:8px;font:inherit}
    .toggle{display:flex;align-items:center;gap:.7rem}.toggle input{width:20px;height:20px;flex:0 0 20px}
    button{padding:.75rem 1rem;min-height:44px;border:1px solid #b9dfb3;border-radius:8px;background:#eaf7e8;color:#246f24;font:inherit;font-weight:700;cursor:pointer}button:disabled{opacity:.6}
    .help{color:#526454;font-size:.85rem;line-height:1.6}.error{padding:1rem;background:#fff0ef;color:#9c2323}
    @media(max-width:650px){.grid{grid-template-columns:minmax(0,1fr)}}
  `],
})
export class DatosCotizacionComponent implements OnInit {
  @Input({required:true}) cotizacionId = '';
  @Output() guardado = new EventEmitter<DatosCotizacionRespuesta>();
  @Output() cerrar = new EventEmitter<void>();
  readonly auth = inject(AuthService);
  private readonly api = inject(CotizacionesService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy = inject(DestroyRef);
  private readonly confirmacion=inject(ConfirmacionService);
  private original='';
  get modificado(){return this.original!==JSON.stringify(this.datos);}
  async pedirCerrar(){
    if(this.guardando)return;
    if(this.modificado && !await this.confirmacion.confirmar({titulo:'Cerrar datos de cotización',mensaje:'Hay cambios sin guardar.',textoConfirmar:'Descartar y cerrar'}))return;
    this.cerrar.emit();
  }
  respuesta?: DatosCotizacionRespuesta;
  datos: DatosDocumentoCotizacion = {titulo:''};
  cargando = true; guardando = false; error = ''; motivo = ''; sincronizar = false;
  readonly campos: {clave: 'introduccion'|'nota'|'formaPago'|'validezOferta'|'informacionMuestras'|'tiempoEntrega';nombre:string;maximo:number}[] = [
    {clave:'introduccion',nombre:'Texto introductorio (opcional)',maximo:4000},
    {clave:'nota',nombre:'Nota (opcional)',maximo:4000},
    {clave:'tiempoEntrega',nombre:'Tiempo de entrega de resultados (opcional)',maximo:1000},
    {clave:'formaPago',nombre:'Forma de pago (opcional)',maximo:2000},
    {clave:'validezOferta',nombre:'Validez de la oferta (opcional)',maximo:1000},
    {clave:'informacionMuestras',nombre:'Información sobre muestras (opcional)',maximo:4000},
  ];
  ngOnInit() {
    this.api.datosDocumento(this.cotizacionId).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next:r=>{this.respuesta=r;this.datos={...r.datos};this.original=JSON.stringify(this.datos);this.cargando=false;this.cdr.markForCheck();},
      error:()=>{this.cargando=false;this.error='No se pudieron consultar los datos. Cierra y vuelve a intentarlo.';this.cdr.markForCheck();},
    });
  }
  guardar() {
    if (!this.respuesta?.editable || this.guardando || !this.motivo.trim()) return;
    this.guardando=true;this.error='';
    this.api.guardarDatos(this.cotizacionId,this.respuesta.version,this.datos,this.respuesta.versionSolicitud,
      this.sincronizar,this.motivo.trim()).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next:r=>{this.respuesta=r;this.datos={...r.datos};this.original=JSON.stringify(this.datos);this.guardando=false;this.guardado.emit(r);this.cdr.markForCheck();},
      error:e=>{this.guardando=false;this.error=e.status===412 || e.status===409
        ? 'Los datos cambiaron o el estado no admite esta edición. Conserva tu texto y vuelve a abrir para comparar.'
        : e.error?.errors?.cotizacion?.[0] ?? e.error?.title ?? 'No se pudieron guardar los datos.';this.cdr.markForCheck();},
    });
  }
}
