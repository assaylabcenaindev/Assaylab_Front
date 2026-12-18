import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { InformesComponent } from './informes.component';
import { FirmaUsuario, InformeBandeja, InformeRespuesta, InformesService } from '../../core/services/informes.service';
import { AuthService } from '../../core/services/auth.service';

describe('Selección de imágenes de emisión', () => {
  const firma = (id: string): FirmaUsuario => ({id, nombreArchivo: id+'.png', tipoContenido:'image/png', sha256:'a'.repeat(64), creadaEn:'2026-12-10'});
  const base: InformeBandeja = {ordenTrabajoId:'ot',informeId:'inf',numeroOrden:'SINTETICO',clienteNombre:'Cliente sintético',clienteEmail:'',cantidadAnalisis:1,estado:'EnRevision'};
  let api: jasmine.SpyObj<InformesService>;
  beforeEach(() => {
    api=jasmine.createSpyObj('InformesService',['listarFirmas','listarSellos','imagenCredencial','emitirFinal','listarPendientes']);
    api.listarFirmas.and.returnValue(of([firma('firma-a'),firma('firma-b')]));
    api.listarSellos.and.returnValue(of([firma('sello-a')]));
    api.imagenCredencial.and.returnValue(of(new Blob(['imagen'],{type:'image/png'})));
    api.emitirFinal.and.returnValue(of({id:'inf',ordenTrabajoId:'ot',numeroVersion:1,estado:'Emitido'} as InformeRespuesta));
    api.listarPendientes.and.returnValue(of({items:[],pagina:1,haySiguiente:false}));
    spyOn(URL,'createObjectURL').and.returnValue('blob:imagen-sintetica');
    spyOn(URL,'revokeObjectURL');
    TestBed.configureTestingModule({imports:[InformesComponent],providers:[provideHttpClient(),provideHttpClientTesting(),provideZonelessChangeDetection(),provideRouter([]),
      {provide:InformesService,useValue:api},{provide:AuthService,useValue:{tienePermiso:()=>true}}]});
  });
  it('requiere escoger una de varias firmas y envía los identificadores elegidos',async()=>{
    const c=TestBed.createComponent(InformesComponent).componentInstance;
    await c.abrirEmision(base); c.emision!.conFirmaYSello=true;
    expect(c.emision!.firmaId).toBeUndefined();
    expect(c.emision!.selloId).toBe('sello-a');
    expect(c.seleccionEmisionCompleta).toBeFalse();c.confirmarEmision();expect(api.emitirFinal).not.toHaveBeenCalled();
    c.emision!.firmaId='firma-b';expect(c.seleccionEmisionCompleta).toBeTrue();c.confirmarEmision();
    expect(api.emitirFinal).toHaveBeenCalledOnceWith('inf',true,jasmine.any(String),'firma-b','sello-a');
  });
  it('carga la preferencia del expediente y bloquea una imagen que ya no aparece disponible',async()=>{
    const c=TestBed.createComponent(InformesComponent).componentInstance;
    await c.abrirEmision({...base,firmaSugeridaId:'firma-a',selloSugeridoId:'sello-a'});c.emision!.conFirmaYSello=true;
    expect(c.emision!.firmaId).toBe('firma-a');expect(c.seleccionEmisionCompleta).toBeTrue();
    c.firmasDisponibles=c.firmasDisponibles.filter(f=>f.id!=='firma-a');
    expect(c.seleccionEmisionCompleta).toBeFalse();
    api.listarFirmas.and.returnValue(of([firma('firma-b')]));
    await c.abrirEmision({...base,firmaSugeridaId:'firma-a',selloSugeridoId:'sello-a'});c.emision!.conFirmaYSello=true;
    expect(c.emision!.firmaId).toBeUndefined();
    expect(c.seleccionEmisionCompleta).toBeFalse();
  });
  it('utiliza el sello vigente aunque el expediente conserve la referencia al sello reemplazado',async()=>{
    const c=TestBed.createComponent(InformesComponent).componentInstance;
    await c.abrirEmision({...base,firmaSugeridaId:'firma-a',selloSugeridoId:'sello-retirado'});c.emision!.conFirmaYSello=true;
    expect(c.emision!.selloId).toBe('sello-a');expect(c.seleccionEmisionCompleta).toBeTrue();
  });
});
