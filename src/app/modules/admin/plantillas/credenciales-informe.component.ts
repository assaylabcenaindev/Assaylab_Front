import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnDestroy, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FirmaUsuario, InformesService } from '../../../core/services/informes.service';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';
type Tipo = 'firma' | 'sello';
@Component({
  selector: 'app-credenciales-informe', standalone: true, imports: [CommonModule],
  template: `<section><h3>Firmas y sello institucional del informe</h3>
    <p class="ayuda">Agrega firmas para elegir al emitir. El sello institucional es único y solo se reemplaza. Las imágenes anteriores se conservan en los informes históricos.</p>
    <p *ngIf="error" class="mensaje error" role="alert">{{error}}</p><p *ngIf="aviso" class="mensaje exito" role="status">{{aviso}}</p>
    <div class="grid"><article *ngFor="let tipo of tipos">
      <h4>{{tipo==='firma'?'Firmas institucionales':'Sello institucional'}}</h4>
      <p *ngIf="!listas[tipo].length">No hay imágenes disponibles.</p>
      <div class="credencial" *ngFor="let item of listas[tipo]">
        <div class="vista-imagen"><img *ngIf="imagenes[item.id]" [src]="imagenes[item.id]" [alt]="item.nombreArchivo"></div>
        <p>{{item.nombreArchivo}}</p>
        <button *ngIf="tipo==='firma'" type="button" (click)="quitar(tipo,item)" [disabled]="guardando || listas.firma.length<=1">Quitar firma</button>
      </div>
      <p class="ayuda" *ngIf="tipo==='firma' && listas.firma.length===1">Debe conservarse al menos una firma disponible.</p>
      <label>{{tipo==='firma'?(listas.firma.length?'Agregar otra firma':'Agregar firma'):'Reemplazar sello institucional'}}<input type="file" accept="image/png,image/jpeg" (change)="seleccionar(tipo,$event)" [disabled]="guardando"><small>PNG o JPEG, máximo 2 MB. {{tipo==='firma'?'Las demás firmas se conservan.':'El sello actual permanece hasta completar el reemplazo.'}}</small></label>
      <p class="pendiente" *ngIf="archivos[tipo]">Seleccionado: {{archivos[tipo]?.name}}</p>
      <button type="button" (click)="guardar(tipo)" [disabled]="guardando || !archivos[tipo]">{{guardando?'Guardando…':tipo==='firma'?'Agregar firma':'Reemplazar sello institucional'}}</button>
    </article></div></section>`,
  styleUrl: './credenciales-informe.component.css',
})
export class CredencialesInformeComponent implements OnInit, OnDestroy {
  private readonly api = inject(InformesService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy = inject(DestroyRef);
  private readonly confirmacion = inject(ConfirmacionService);
  readonly tipos = ['firma','sello'] as const;
  listas: Record<Tipo,FirmaUsuario[]> = {firma: [], sello: []};
  imagenes: Record<string,string> = {};
  archivos: Partial<Record<Tipo,File>> = {};
  guardando = false; error = ''; aviso = '';
  ngOnInit(){ for(const tipo of this.tipos) this.cargar(tipo); }
  ngOnDestroy(){ for(const url of Object.values(this.imagenes)) URL.revokeObjectURL(url); }
  cargar(tipo: Tipo){
    (tipo==='firma'?this.api.listarFirmas():this.api.listarSellos()).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: items => {
        for(const old of this.listas[tipo]) { if(this.imagenes[old.id]) URL.revokeObjectURL(this.imagenes[old.id]); delete this.imagenes[old.id]; }
        this.listas[tipo] = items;
        for(const item of items) this.api.imagenCredencial(item.id,tipo).pipe(takeUntilDestroyed(this.destroy)).subscribe({
          next: blob => { this.imagenes[item.id] = URL.createObjectURL(blob); this.cdr.markForCheck(); },
          error: () => { this.error = 'No se pudo visualizar una imagen. Reintenta la consulta.'; this.cdr.markForCheck(); },
        });
        this.cdr.markForCheck();
      },
      error: () => { this.error = 'No se pudieron consultar las imágenes institucionales.'; this.cdr.markForCheck(); },
    });
  }
  seleccionar(tipo: Tipo,e: Event){
    const input=e.target as HTMLInputElement; const f=input.files?.[0]; input.value=''; this.archivos[tipo]=undefined; this.error='';
    if(f && (!['image/png','image/jpeg'].includes(f.type) || f.size===0 || f.size>2_000_000)){this.error='Elige una imagen PNG/JPEG de hasta 2 MB.';return;}
    this.archivos[tipo]=f;
  }
  guardar(tipo: Tipo){
    const file=this.archivos[tipo]; if(!file || this.guardando)return; this.guardando=true; this.error='';
    (tipo==='firma'?this.api.registrarFirma(file):this.api.registrarSello(file)).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next:()=>{this.guardando=false;this.archivos[tipo]=undefined;this.aviso=tipo==='firma'?'Firma agregada. Las demás firmas y los documentos anteriores se conservan.':'Sello reemplazado. Los informes históricos conservan el sello anterior.';this.cargar(tipo);this.cdr.markForCheck();},
      error:()=>{this.guardando=false;this.error='No se pudo guardar la imagen. Se conserva la anterior; verifica el archivo y tus permisos.';this.cdr.markForCheck();},
    });
  }
  async quitar(tipo: Tipo,item: FirmaUsuario){
    if(tipo!=='firma' || this.listas.firma.length<=1 || this.guardando || !await this.confirmacion.confirmar({titulo:'Quitar '+tipo, mensaje:'Se retirará de futuras emisiones. Los informes históricos conservarán la imagen utilizada.',textoConfirmar:'Quitar '+tipo}))return;
    this.guardando=true;this.error='';
    this.api.retirarCredencial(item.id,tipo).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next:()=>{this.guardando=false;this.aviso='Imagen retirada de futuras emisiones. Histórico conservado.';this.cargar(tipo);this.cdr.markForCheck();},
      error:()=>{this.guardando=false;this.error='No se pudo retirar la imagen.';this.cdr.markForCheck();},
    });
  }
}
