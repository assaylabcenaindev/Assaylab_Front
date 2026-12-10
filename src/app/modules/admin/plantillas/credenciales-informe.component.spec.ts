import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { defer, of } from 'rxjs';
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
});
