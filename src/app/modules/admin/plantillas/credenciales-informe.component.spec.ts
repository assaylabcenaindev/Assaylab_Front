import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { defer, of, throwError } from 'rxjs';
import { CredencialesInformeComponent } from './credenciales-informe.component';
import { FirmaUsuario, InformesService } from '../../../core/services/informes.service';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';

describe('Colección institucional de imágenes',()=>{
  it('agrega una segunda firma sin sustituir la primera y permite retirarla con confirmación',async()=>{
    const item=(id:string):FirmaUsuario=>({id,nombreArchivo:id+'.png',tipoContenido:'image/png',sha256:'a'.repeat(64),creadaEn:'2026-12-10'});
    let firmas=[item('primera')];
    const api=jasmine.createSpyObj<InformesService>('InformesService',['listarFirmas','listarSellos','imagenCredencial','registrarFirma','retirarCredencial']);
    api.listarFirmas.and.returnValue(defer(()=>of([...firmas])));api.listarSellos.and.returnValue(of([]));
    api.imagenCredencial.and.returnValue(of(new Blob(['imagen'],{type:'image/png'})));
    api.registrarFirma.and.callFake(()=>{firmas.push(item('segunda'));return of(item('segunda'));});
    api.retirarCredencial.and.callFake(id=>{firmas=firmas.filter(f=>f.id!==id);return of(undefined);});
    const confirmar=jasmine.createSpy().and.resolveTo(true);
    spyOn(URL,'createObjectURL').and.returnValue('blob:imagen-sintetica');spyOn(URL,'revokeObjectURL');
    TestBed.configureTestingModule({imports:[CredencialesInformeComponent],providers:[provideZonelessChangeDetection(),
      {provide:InformesService,useValue:api},{provide:ConfirmacionService,useValue:{confirmar}}]});
    const c=TestBed.createComponent(CredencialesInformeComponent).componentInstance;c.ngOnInit();
    c.archivos.firma=new File(['imagen'],'segunda.png',{type:'image/png'});c.guardar('firma');
    expect(c.listas.firma.map(x=>x.id)).toEqual(['primera','segunda']);
    await c.quitar('firma',item('segunda'));
    expect(confirmar).toHaveBeenCalled();expect(api.retirarCredencial).toHaveBeenCalledWith('segunda','firma');
    expect(c.listas.firma.map(x=>x.id)).toEqual(['primera']);expect(c.aviso).toContain('Histórico conservado');
  });
  it('reemplaza el sello único y conserva el anterior si falla la carga; no permite quitarlo ni quitar la última firma',async()=>{
    const item=(id:string):FirmaUsuario=>({id,nombreArchivo:id+'.png',tipoContenido:'image/png',sha256:'a'.repeat(64),creadaEn:'2026-12-10'});
    let sello=item('anterior');
    const api=jasmine.createSpyObj<InformesService>('InformesService',['listarFirmas','listarSellos','imagenCredencial','registrarSello','retirarCredencial']);
    api.listarFirmas.and.returnValue(of([item('unica')]));api.listarSellos.and.returnValue(defer(()=>of([sello])));
    api.imagenCredencial.and.returnValue(of(new Blob(['imagen'],{type:'image/png'})));
    api.registrarSello.and.returnValue(throwError(()=>({status:422})));
    spyOn(URL,'createObjectURL').and.returnValue('blob:sintetica');spyOn(URL,'revokeObjectURL');
    const confirmar=jasmine.createSpy().and.resolveTo(true);
    TestBed.configureTestingModule({imports:[CredencialesInformeComponent],providers:[provideZonelessChangeDetection(),
      {provide:InformesService,useValue:api},{provide:ConfirmacionService,useValue:{confirmar}}]});
    const f=TestBed.createComponent(CredencialesInformeComponent);f.detectChanges();const c=f.componentInstance;
    expect(f.nativeElement.textContent).toContain('Reemplazar sello institucional');
    expect(f.nativeElement.textContent).not.toContain('Quitar sello');
    c.archivos.sello=new File(['imagen'],'nuevo.png',{type:'image/png'});c.guardar('sello');
    expect(c.listas.sello[0].id).toBe('anterior');
    expect(c.error).toContain('Se conserva la anterior');
    await c.quitar('sello',sello);await c.quitar('firma',item('unica'));
    expect(confirmar).not.toHaveBeenCalled();expect(api.retirarCredencial).not.toHaveBeenCalled();
    api.registrarSello.and.callFake(()=>{sello=item('nuevo');return of(sello);});c.guardar('sello');
    expect(c.listas.sello.map(x=>x.id)).toEqual(['nuevo']);
    expect(c.aviso).toContain('Sello reemplazado');
  });
});
