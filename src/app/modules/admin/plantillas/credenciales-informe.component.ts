import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnDestroy, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { InformesService } from '../../../core/services/informes.service';

@Component({
  selector:'app-credenciales-informe',standalone:true,imports:[CommonModule],
  template:`<section><h3>Firma y sello institucionales</h3>
    <p class="ayuda">Se muestran al final del informe y de cada anexo cuando se incluyen credenciales. Los documentos anteriores no cambian. Son independientes del logo de cabecera.</p>
    <p *ngIf="error" class="mensaje error" role="alert">{{error}}</p><p *ngIf="aviso" class="mensaje exito" role="status">{{aviso}}</p>
    <div class="grid"><article *ngFor="let tipo of tipos">
      <h4>{{tipo==='firma'?'Firma institucional':'Sello institucional'}}</h4>
      <div class="vista-imagen"><img *ngIf="imagenes[tipo]" [src]="imagenes[tipo]" [alt]="tipo+' institucional activa'">
      <p *ngIf="!imagenes[tipo]">Sin imagen disponible.</p></div>
      <label>Seleccionar {{tipo}}<input type="file" accept="image/png,image/jpeg" (change)="seleccionar(tipo,$event)" [disabled]="guardando"><small>PNG o JPEG, máximo 2 MB.</small></label>
      <p class="pendiente" *ngIf="archivos[tipo]">Seleccionado: {{archivos[tipo]?.name}}. Pendiente de guardar.</p>
      <button type="button" (click)="guardar(tipo)" [disabled]="guardando || !archivos[tipo]">{{guardando?'Guardando…':'Guardar '+tipo}}</button>
    </article></div>
  </section>`,
  styleUrl:'./credenciales-informe.component.css',
})
export class CredencialesInformeComponent implements OnInit,OnDestroy {
  private readonly api=inject(InformesService);
  private readonly cdr=inject(ChangeDetectorRef);
  private readonly destroy=inject(DestroyRef);
  readonly tipos=['firma','sello'] as const;
  imagenes:Partial<Record<'firma'|'sello',string>>={};
  archivos:Partial<Record<'firma'|'sello',File>>={};
  guardando=false;error='';aviso='';
  ngOnInit(){for(const tipo of this.tipos)this.cargar(tipo);}
  ngOnDestroy(){for(const url of Object.values(this.imagenes))if(url)URL.revokeObjectURL(url);}
  cargar(tipo:'firma'|'sello'){
    (tipo==='firma'?this.api.obtenerFirmaImagen():this.api.obtenerSelloImagen()).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next:blob=>{const anterior=this.imagenes[tipo];if(anterior)URL.revokeObjectURL(anterior);this.imagenes[tipo]=URL.createObjectURL(blob);this.cdr.markForCheck();},
      error:()=>{this.cdr.markForCheck();},
    });
  }
  seleccionar(tipo:'firma'|'sello',e:Event){
    const f=(e.target as HTMLInputElement).files?.[0];this.archivos[tipo]=undefined;this.error='';
    if(f && (!['image/png','image/jpeg'].includes(f.type) || f.size>2_000_000)){this.error='Elige una imagen PNG/JPEG de hasta 2 MB.';return;}
    this.archivos[tipo]=f;
  }
  guardar(tipo:'firma'|'sello'){
    const file=this.archivos[tipo];if(!file || this.guardando)return;this.guardando=true;this.error='';
    (tipo==='firma'?this.api.registrarFirma(file):this.api.registrarSello(file)).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next:()=>{this.guardando=false;this.archivos[tipo]=undefined;this.aviso='Imagen actualizada. Los documentos anteriores no cambian.';this.cargar(tipo);this.cdr.markForCheck();},
      error:()=>{this.guardando=false;this.error='No se pudo registrar la imagen. Verifica el archivo y tus permisos.';this.cdr.markForCheck();},
    });
  }
}
