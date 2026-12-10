import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { of, throwError } from 'rxjs';
import { DatosCotizacionComponent } from './datos-cotizacion.component';
import { CotizacionesService, DatosCotizacionRespuesta } from '../../core/services/cotizaciones.service';
import { AuthService } from '../../core/services/auth.service';

describe('DatosCotizacionComponent',()=>{
  const respuesta:DatosCotizacionRespuesta={datos:{titulo:'Empresa sintética',destinatario:'Persona sintética',email:'prueba@example.test'},
    numeroDocumento:'4474-00-FQ1',version:2,versionSolicitud:3,editable:true,puedeSincronizarSolicitud:true};
  let api:jasmine.SpyObj<CotizacionesService>;
  beforeEach(()=>{
    api=jasmine.createSpyObj('CotizacionesService',['datosDocumento','guardarDatos']);
    api.datosDocumento.and.returnValue(of(respuesta));
    TestBed.configureTestingModule({imports:[DatosCotizacionComponent],providers:[provideZonelessChangeDetection(),
      {provide:CotizacionesService,useValue:api},{provide:AuthService,useValue:{tienePermiso:()=>true}}]});
  });
  it('consulta los datos de la cotización y conserva el número documental sin alterar el ID interno',()=>{
    const c=TestBed.createComponent(DatosCotizacionComponent).componentInstance;c.cotizacionId='cot-sintetica';c.ngOnInit();
    expect(api.datosDocumento).toHaveBeenCalledWith('cot-sintetica');
    expect(c.respuesta?.numeroDocumento).toBe('4474-00-FQ1');
    expect(c.datos.email).toBe('prueba@example.test');
  });
  it('guarda con doble versión y sincronización explícita, no automática',()=>{
    const c=TestBed.createComponent(DatosCotizacionComponent).componentInstance;c.cotizacionId='cot';c.ngOnInit();
    api.guardarDatos.and.returnValue(of({...respuesta,version:4}));
    c.motivo='Verificación de contacto';c.guardar();
    expect(api.guardarDatos).toHaveBeenCalledWith('cot',2,c.datos,3,false,'Verificación de contacto');
    expect(c.respuesta?.version).toBe(4);
  });
  it('conserva el texto del usuario ante un conflicto de concurrencia',()=>{
    const c=TestBed.createComponent(DatosCotizacionComponent).componentInstance;c.cotizacionId='cot';c.ngOnInit();
    c.datos.titulo='Cambio pendiente';c.motivo='Revisión';
    api.guardarDatos.and.returnValue(throwError(()=>({status:412})));c.guardar();
    expect(c.datos.titulo).toBe('Cambio pendiente');
    expect(c.error).toContain('cambiaron');expect(c.guardando).toBeFalse();
  });
  it('no edita documentos emitidos ni guarda sin motivo',()=>{
    const c=TestBed.createComponent(DatosCotizacionComponent).componentInstance;c.ngOnInit();c.guardar();
    expect(api.guardarDatos).not.toHaveBeenCalled();
    c.respuesta={...respuesta,editable:false};c.motivo='Prueba';c.guardar();
    expect(api.guardarDatos).not.toHaveBeenCalled();
  });
});
