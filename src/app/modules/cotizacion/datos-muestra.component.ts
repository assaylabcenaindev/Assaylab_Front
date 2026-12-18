import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, EventEmitter, Input, OnChanges, Output, QueryList, SimpleChanges, ViewChildren, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription, timeout } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { EtiquetaInformeComponent } from '../../shared/etiqueta-informe.component';
import { OrganolepticosEditorComponent } from '../../shared/organolepticos-editor.component';
import { FechaDocumentalComponent } from '../../shared/fecha-documental.component';
import { TemperaturaRecepcionComponent } from '../../shared/temperatura-recepcion.component';
import { fechaDocumentalAVista } from '../../shared/fecha-formato';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import { DatosMuestraExpediente, SolicitudRespuesta, MuestraTrazabilidadEntrada, SolicitudesService } from '../../core/services/solicitudes.service';

type SeccionMuestra = 'identificacion' | 'recepcion' | 'organolepticos';
interface CampoMuestra { clave: keyof MuestraTrazabilidadEntrada; etiqueta: string; tipo?: 'date' | 'datetime-local'; }
const IDENTIFICACION: CampoMuestra[] = [
  { clave: 'matriz', etiqueta: 'Muestra' }, { clave: 'descripcion', etiqueta: 'Descripción' },
  { clave: 'lote', etiqueta: 'Lote / identificación' },
  { clave: 'fechaElaboracion', etiqueta: 'Fecha de elaboración', tipo: 'date' },
  { clave: 'fechaVencimiento', etiqueta: 'Fecha de vencimiento', tipo: 'date' },
  { clave: 'fechaHoraToma', etiqueta: 'Fecha y hora de toma', tipo: 'datetime-local' },
  { clave: 'lugarToma', etiqueta: 'Lugar de toma' }, { clave: 'responsableToma', etiqueta: 'Responsable' },
  { clave: 'muestraTomadaPor', etiqueta: 'Muestra tomada por' },
];
const RECEPCION: CampoMuestra[] = [
  { clave: 'temperaturaRecepcion', etiqueta: 'Temperatura' },
  { clave: 'contenidoDeclarado', etiqueta: 'Contenido declarado' },
  { clave: 'contenidoEncontrado', etiqueta: 'Contenido encontrado' },
  { clave: 'tipoEnvase', etiqueta: 'Tipo de envase' },
];

@Component({
  selector: 'app-datos-muestra',
  standalone: true,
  imports: [CommonModule, FormsModule, EtiquetaInformeComponent, OrganolepticosEditorComponent,
    FechaDocumentalComponent, TemperaturaRecepcionComponent],
  template: `
    <p *ngIf="cargando" role="status">Cargando datos vigentes de la muestra…</p>
    <p *ngIf="!origen && mensaje" role="alert">{{ mensaje }}</p>
    <section *ngIf="origen && permitido">
      <h2>{{ ordenId ? 'Datos compartidos del expediente' : 'Datos de la muestra · opcionales en cotización' }}</h2>
      <p>Es el mismo registro de Solicitud, Cotización, Orden de trabajo e Informe.
        Guardar actualiza los datos vigentes; no modifica precios ni documentos ya emitidos.</p>
      <nav *ngIf="ordenId" class="module-tabs" aria-label="Datos de la orden de trabajo">
        <button type="button" [class.active]="seccion==='identificacion'" (click)="cambiarSeccion('identificacion')" [disabled]="guardando">Datos de la muestra</button>
        <button type="button" [class.active]="seccion==='recepcion'" (click)="cambiarSeccion('recepcion')" [disabled]="guardando">Condiciones ambientales de recepción en el laboratorio</button>
        <button type="button" [class.active]="seccion==='organolepticos'" (click)="cambiarSeccion('organolepticos')" [disabled]="guardando">Características organolépticas</button>
      </nav>
      <p *ngIf="ordenId && !puedeEditar">Consulta de datos. Para completar la etapa técnica, toma la orden o solicita acceso al responsable autorizado.</p>
      <details *ngFor="let muestra of muestras; let i = index" open>
        <summary>{{ origen.muestras[i].descripcion || origen.muestras[i].nombre || 'Muestra pendiente de identificación' }}</summary>
        <dl *ngIf="ordenId" class="fechas">
          <div><dt>Fecha de recepción</dt><dd>{{ fechaVista(origen.muestras[i].datosDocumentales?.fechaRecepcion || origen.muestras[i].fechaRecepcion) }}</dd></div>
          <div><dt>Inicio de ensayo</dt><dd>{{ fechaVista(origen.muestras[i].periodoEnsayoInicio) }}</dd></div>
          <div><dt>Fin de ensayo</dt><dd>{{ fechaVista(origen.muestras[i].periodoEnsayoFin) }}</dd></div>
        </dl>
        <small *ngIf="ordenId">Recepción: llegada a la bandeja. Inicio: primera toma de trabajo. Fin: Enviar a informe. No son la fecha de emisión.</small>
        <div class="grid" *ngIf="seccion!=='organolepticos'">
          <ng-container *ngFor="let campo of campos">
          <div *ngIf="campo.clave === 'temperaturaRecepcion'; else otroCampo" class="campo">
            <app-etiqueta-informe campo="temperaturaRecepcion"></app-etiqueta-informe>
            <app-temperatura-recepcion [valor]="muestra.temperaturaRecepcion"
              (valorChange)="cambiar(i,'temperaturaRecepcion',$event)"
              [disabled]="!puedeEditar || guardando || cargando || !datosVigentes"></app-temperatura-recepcion>
          </div>
          <ng-template #otroCampo>
          <label><app-etiqueta-informe [campo]="campo.clave"></app-etiqueta-informe>
            <app-fecha-documental *ngIf="campo.tipo" [ngModel]="muestra[campo.clave]"
              (ngModelChange)="cambiar(i,campo.clave,$event)" [ngModelOptions]="{standalone:true}"
              [conHora]="campo.tipo==='datetime-local'" [etiqueta]="campo.etiqueta"
              [disabled]="!puedeEditar || guardando || cargando || !datosVigentes"></app-fecha-documental>
            <input *ngIf="!campo.tipo && seccion==='identificacion'" type="text" [ngModel]="muestra[campo.clave]"
              (ngModelChange)="cambiar(i,campo.clave,$event)" [ngModelOptions]="{standalone:true}"
              [disabled]="!puedeEditar || guardando || cargando || !datosVigentes" [attr.maxlength]="maximo(campo.clave)">
            <textarea *ngIf="!campo.tipo && seccion==='recepcion'" rows="2" [ngModel]="muestra[campo.clave]"
              (ngModelChange)="cambiar(i,campo.clave,$event)" [ngModelOptions]="{standalone:true}"
              [disabled]="!puedeEditar || guardando || cargando || !datosVigentes" [attr.maxlength]="maximo(campo.clave)"></textarea>
          </label>
          </ng-template>
          </ng-container>
        </div>
        <ng-container *ngIf="!ordenId || seccion==='organolepticos'">
          <h3>Características organolépticas</h3>
          <p *ngIf="ordenId && !origen.puedeResultados">Solo el analista asignado o el responsable técnico puede registrar estos resultados.</p>
          <app-organolepticos-editor [modo]="ordenId ? 'trabajo' : 'muestra'" [ngModel]="muestra.organolepticos"
            (ngModelChange)="cambiarOrganolepticos(i,$event)" [ngModelOptions]="{standalone:true}"
            [disabled]="!puedeEditar || (!!ordenId && !origen.puedeResultados) || guardando || cargando || !datosVigentes"></app-organolepticos-editor>
        </ng-container>
      </details>
      <p *ngIf="!ordenId">Las condiciones de recepción y los resultados organolépticos se completan en la Orden de trabajo.</p>
      <button type="button" (click)="guardar()" [disabled]="!puedeEditar || guardando || cargando || !datosVigentes || !modificado || (!!ordenId && seccion==='organolepticos' && !origen.puedeResultados)">Guardar datos de muestra</button>
      <button *ngIf="!datosVigentes && !cargando" type="button" (click)="ngOnChanges()">Recargar datos vigentes</button>
      <p role="status">{{ mensaje }}</p>
    </section>`,
  styles: [`
    section { margin: 1rem 0; padding: 1rem; border: 1px solid #d5e5d3; border-radius: 12px; }
    .grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; margin: 1rem 0; }
    label, .campo { display: grid; gap: 5px; min-width: 0; }
    input, textarea { padding: .75rem; font: inherit; width: 100%; box-sizing: border-box; border: 1px solid #cbd5ce; border-radius: 10px; line-height: 1.5; }
    textarea { resize: vertical; }
    summary { cursor: pointer; padding: 10px; } .module-tabs { display:flex; flex-wrap:wrap; gap:.5rem; margin:1rem 0; }
    button { font:inherit; padding:.7rem; border:1px solid #b9dfb3; border-radius:8px; background:#fff; color:#246f24; cursor:pointer; }
    button.active { background:#eaf7e8; border-color:#246f24; } button:disabled { opacity:.6; cursor:default; }
    .fechas { display:grid; gap:.65rem; } dt { font-weight:600; } dd { margin:.3rem 0; color:#000; }
  `],
})
export class DatosMuestraComponent implements OnChanges {
  @ViewChildren(OrganolepticosEditorComponent) editores?: QueryList<OrganolepticosEditorComponent>;
  private readonly api = inject(SolicitudesService);
  private readonly auth = inject(AuthService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  @Input() solicitud?: SolicitudRespuesta;
  @Input() ordenId?: string;
  @Output() modificadoChange = new EventEmitter<boolean>();
  @Output() guardado = new EventEmitter<void>();
  @Output() guardandoChange = new EventEmitter<boolean>();
  origen?: DatosMuestraExpediente;
  muestras: MuestraTrazabilidadEntrada[] = [];
  seccion: SeccionMuestra = 'identificacion';
  guardando = false; cargando = false; datosVigentes = false; modificado = false; mensaje = '';
  private lectura?: Subscription;
  get campos(): CampoMuestra[] { return this.seccion === 'recepcion' && this.ordenId ? RECEPCION : IDENTIFICACION; }
  get permitido(): boolean {
    return !!this.ordenId || (this.auth.tienePermiso('MUESTRA_TRAZABILIDAD_EDITAR')
      && ['SOLICITUDAPROBADA', 'COTIZADA', 'APROBADA', 'PAGADA', 'ENANALISIS', 'ENINFORME']
        .includes((this.solicitud?.estado ?? '').replaceAll('_', '').toUpperCase()));
  }
  get puedeEditar(): boolean { return this.ordenId ? this.origen?.puedeEditar === true : this.permitido; }
  fechaVista(valor?: string): string { return fechaDocumentalAVista(valor ?? '', false) || valor || 'Pendiente'; }
  maximo(clave: keyof MuestraTrazabilidadEntrada): number {
    return clave === 'descripcion' ? 500 : clave === 'lote' || clave === 'temperaturaRecepcion' || clave === 'contenidoEncontrado' ? 100
      : clave === 'contenidoDeclarado' ? 150 : clave === 'responsableToma' || clave === 'muestraTomadaPor' ? 200 : 250;
  }
  ngOnChanges(cambios?: SimpleChanges): void {
    if (cambios && !cambios['solicitud'] && !cambios['ordenId']) return;
    this.lectura?.unsubscribe(); this.datosVigentes = false;
    this.origen = this.solicitud; this.cargarCampos();
    if (!this.permitido || (!this.ordenId && !this.solicitud)) return;
    this.cargando = true; this.mensaje = '';
    const lectura: Observable<DatosMuestraExpediente> = this.ordenId ? this.api.datosMuestraOrden(this.ordenId) : this.api.obtener(this.solicitud!.id);
    this.lectura = lectura.pipe(timeout(15000), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: actualizada => {
        this.origen = actualizada;
        if (this.solicitud && !this.ordenId) Object.assign(this.solicitud, actualizada);
        this.cargarCampos(); this.datosVigentes = true; this.cargando = false; this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false; this.mensaje = 'No se pudieron cargar los datos actuales. Recarga antes de editarlos.'; this.cdr.markForCheck();
      },
    });
  }
  private cargarCampos(): void {
    this.muestras = (this.origen?.muestras ?? []).map(m => {
      const entrada: MuestraTrazabilidadEntrada = { muestraId: m.id,
        ...(m.organolepticos ? { organolepticos: { ...m.organolepticos, otros: m.organolepticos.otros?.map(f => ({ ...f })) } } : {}) };
      for (const campo of [...IDENTIFICACION, ...RECEPCION]) {
        const documental = m.datosDocumentales?.[campo.clave as keyof typeof m.datosDocumentales];
        const valor = documental ?? (campo.clave === 'descripcion' ? m.descripcion ?? m.nombre : m[campo.clave as keyof typeof m]);
        if (typeof valor === 'string') Object.assign(entrada, { [campo.clave]: valor });
      }
      return entrada;
    });
    this.marcar(false); this.mensaje = '';
  }
  async cambiarSeccion(seccion: SeccionMuestra): Promise<void> {
    if (this.guardando || this.seccion === seccion) return;
    if (this.modificado) {
      if (!await this.confirmacion.confirmar({ titulo: 'Cambiar sección', mensaje: 'Hay datos de muestra sin guardar.', textoConfirmar: 'Descartar y cambiar' })) return;
      this.cargarCampos();
    }
    this.seccion = seccion; this.cdr.markForCheck();
  }
  private marcar(valor: boolean): void { this.modificado = valor; this.modificadoChange.emit(valor); }
  cambiar(indice: number, campo: keyof MuestraTrazabilidadEntrada, valor: string): void {
    if (!this.puedeEditar || !this.datosVigentes || !this.campos.some(c => c.clave === campo)) return;
    Object.assign(this.muestras[indice], { [campo]: valor }); this.marcar(true);
  }
  cambiarOrganolepticos(indice: number, valor: MuestraTrazabilidadEntrada['organolepticos']): void {
    if (!this.puedeEditar || !this.datosVigentes
      || (this.ordenId && (this.seccion !== 'organolepticos' || !this.origen?.puedeResultados))) return;
    this.muestras[indice].organolepticos = valor; this.marcar(true);
  }
  guardar(): void {
    if (!this.origen || !this.puedeEditar || this.guardando || this.cargando || !this.datosVigentes) return;
    if (this.ordenId && this.seccion === 'organolepticos' && !this.origen.puedeResultados) return;
    if (this.editores?.some(e => !e.valido)) { this.mensaje = 'Revisa las características añadidas antes de guardar.'; return; }
    const muestras = this.muestras.map(m => {
      const salida: MuestraTrazabilidadEntrada = { muestraId: m.muestraId };
      if (!this.ordenId || this.seccion !== 'organolepticos')
        for (const campo of this.campos)
          if (m[campo.clave] !== undefined) Object.assign(salida, { [campo.clave]: m[campo.clave] });
      if ((!this.ordenId || this.seccion === 'organolepticos') && m.organolepticos !== undefined)
        salida.organolepticos = m.organolepticos;
      return salida;
    });
    this.guardando = true; this.guardandoChange.emit(true);
    const peticion: Observable<DatosMuestraExpediente> = this.ordenId
      ? this.api.actualizarMuestraOrden(this.ordenId, this.seccion, this.origen.version, muestras)
      : this.api.actualizarTrazabilidad(this.origen.id, this.origen.version, muestras);
    peticion.pipe(timeout(20000), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: actualizada => {
        this.origen = actualizada;
        if (this.solicitud && !this.ordenId) Object.assign(this.solicitud, actualizada);
        this.cargarCampos(); this.guardando = false; this.guardandoChange.emit(false);
        this.mensaje = 'Datos compartidos actualizados. Las otras etapas consultan este mismo registro.';
        this.guardado.emit(); this.cdr.markForCheck();
      },
      error: error => {
        this.guardando = false; this.guardandoChange.emit(false);
        if (error.status === 412) this.datosVigentes = false;
        this.mensaje = error.status === 412 ? 'Los datos cambiaron en otra sesión. Recarga antes de guardar; no se sobrescribieron.'
          : Object.values(error.error?.errors ?? {}).flat().join(' ') || error.error?.title || 'No se pudieron guardar los datos.';
        this.cdr.markForCheck();
      },
    });
  }
}
