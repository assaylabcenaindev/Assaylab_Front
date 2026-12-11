import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PlantillasComponent } from './plantillas.component';
import { PlantillasService, PlantillaDocumento } from '../../../core/services/plantillas.service';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';

describe('PlantillasComponent', () => {
  const actual: PlantillaDocumento = { id: 'v1', tipo: 'cotizacion', numeroVersion: 1, nombre: 'Nombre histórico', activa: true, version: 1,
    configuracionJson: JSON.stringify({ titulo: 'Oferta anterior', lema: 'Lema sintético', organizacion: 'Laboratorio sintético', colorPrimario: '#246f24', piePagina: 'Pie sintético', campoLegado: 'Conservar' }) };
  const informe: PlantillaDocumento = { ...actual, id: 'i1', tipo: 'informeResultados',
    configuracionJson: JSON.stringify({ titulo: 'Informe', descripcionLaboratorio: 'Servicio sintético', piePagina: 'Pie anterior', contactoPie: 'Pie vigente' }) };
  const solicitud: PlantillaDocumento = {...actual,id:'s1',tipo:'solicitud',configuracionJson:JSON.stringify({lema:'Lema sintético',piePagina:'Pie sintético'})};
  let api: jasmine.SpyObj<PlantillasService>;
  let confirmar: jasmine.Spy;
  beforeEach(() => {
    api = jasmine.createSpyObj('PlantillasService', ['listar', 'crear', 'activar']);
    api.listar.and.returnValue(of([solicitud, actual, informe]));
    confirmar = jasmine.createSpy().and.resolveTo(true);
    TestBed.configureTestingModule({ imports: [PlantillasComponent], providers: [provideZonelessChangeDetection(), provideRouter([]),
      { provide: PlantillasService, useValue: api }, { provide: AuthService, useValue: { tienePermiso: () => false } },
      { provide: ConfirmacionService, useValue: { confirmar } }] });
  });
  it('abre Solicitud primero y permite únicamente lema y pie con logo, firma y sello', () => {
    const f = TestBed.createComponent(PlantillasComponent);f.detectChanges();
    const c=f.componentInstance;
    expect(c.tipo).toBe('solicitud');expect(c.nombre).toBe('Solicitud de análisis');
    const tabs=[...f.nativeElement.querySelectorAll('.tipos strong')].map((x:any)=>x.textContent.trim());
    expect(tabs).toEqual(['Solicitud de análisis','Cotización','Informe de resultados']);
    expect(c.campos.map(x=>x.clave)).toEqual(['lema','piePagina']);
    c.pestana='credenciales';f.changeDetectorRef.markForCheck();f.detectChanges();
    expect(f.nativeElement.querySelectorAll('input[type=file]').length).toBe(2);
    expect(c.mostrarGuardado).toBeTrue();
  });
  it('muestra nombre fijo y únicamente los cinco textos de cotización, sin servicio comercial ni nombre editable', () => {
    const f = TestBed.createComponent(PlantillasComponent); f.componentInstance.tipo='cotizacion'; f.detectChanges();
    const c = f.componentInstance;
    expect(c.nombre).toBe('Oferta de servicios');
    expect(c.config['campoLegado']).toBe('Conservar');
    expect(c.campos.map(x => x.clave)).toEqual(['lema', 'piePagina', 'terminosCondiciones', 'datosPago', 'procesoQuejas']);
    expect(f.nativeElement.querySelector('input[name=nombre]')).toBeNull();
    expect(f.nativeElement.textContent).not.toContain('Servicio documental Tabla Nutricional');
    expect(f.nativeElement.querySelectorAll('textarea').length).toBe(5);
  });
  it('guarda el nombre y título fijos, conservando los campos legados y la versión anterior', async () => {
    const c = TestBed.createComponent(PlantillasComponent).componentInstance; c.tipo='cotizacion'; c.ngOnInit();
    api.crear.and.returnValue(of({ ...actual, id: 'v2', numeroVersion: 2, activa: false }));
    api.activar.and.returnValue(of({ ...actual, id: 'v2', numeroVersion: 2 }));
    c.config['lema'] = 'Lema revisado'; await c.guardar();
    expect(api.crear).toHaveBeenCalledWith('cotizacion', 'Oferta de servicios', jasmine.objectContaining({ titulo: 'OFERTA DE SERVICIOS', lema: 'Lema revisado', campoLegado: 'Conservar' }));
    expect(api.activar).toHaveBeenCalledWith('v2');
    expect(JSON.parse(actual.configuracionJson).lema).toBe('Lema sintético');
  });
  it('ofrece dos textos para el informe y sincroniza el pie realmente utilizado por el PDF', async () => {
    const c = TestBed.createComponent(PlantillasComponent).componentInstance; c.tipo='cotizacion'; c.ngOnInit(); await c.cambiar('informeResultados');
    expect(c.nombre).toBe('Informe de resultados');
    expect(c.campos.map(x => x.clave)).toEqual(['descripcionLaboratorio', 'contactoPie']);
    c.config['contactoPie'] = 'Pie nuevo';
    api.crear.and.returnValue(of({ ...informe, id: 'i2' })); api.activar.and.returnValue(of({ ...informe, id: 'i2' }));
    await c.guardar();
    expect(api.crear).toHaveBeenCalledWith('informeResultados', 'Informe de resultados', jasmine.objectContaining({
      titulo: 'INFORME DE RESULTADOS', contactoPie: 'Pie nuevo', piePagina: 'Pie nuevo',
    }));
  });
  it('separa logo y credenciales en cotización y conserva cambios al cambiar de subsección', () => {
    const f = TestBed.createComponent(PlantillasComponent); f.componentInstance.tipo='cotizacion'; f.detectChanges(); const c = f.componentInstance;
    c.config['lema'] = 'Pendiente';
    (f.nativeElement.querySelectorAll('.secciones button')[1] as HTMLButtonElement).click(); f.detectChanges();
    expect(f.nativeElement.querySelectorAll('input[type=file]').length).toBe(1);
    (f.nativeElement.querySelectorAll('.secciones button')[2] as HTMLButtonElement).click(); f.detectChanges();
    expect(f.nativeElement.querySelectorAll('input[type=file]').length).toBe(2);
    expect(c.config['lema']).toBe('Pendiente');
    expect(c.modificado).toBeTrue();
  });
  it('no cambia de tipo si se cancela el descarte de datos pendientes', async () => {
    const c = TestBed.createComponent(PlantillasComponent).componentInstance; c.tipo='cotizacion'; c.ngOnInit();
    c.config['lema'] = 'Pendiente'; confirmar.and.resolveTo(false); await c.cambiar('informeResultados');
    expect(c.tipo).toBe('cotizacion'); expect(api.crear).not.toHaveBeenCalled();
  });
  it('no guarda sin modificaciones o tras un fallo de carga y no activa si crear falla', async () => {
    const c = TestBed.createComponent(PlantillasComponent).componentInstance; c.tipo='cotizacion'; c.ngOnInit();
    await c.guardar(); expect(api.crear).not.toHaveBeenCalled();
    c.config['lema'] = 'Modificado'; api.crear.and.returnValue(throwError(() => ({ status: 422 })));
    await c.guardar(); expect(api.activar).not.toHaveBeenCalled(); expect(c.guardando).toBeFalse();
    api.listar.and.returnValue(throwError(() => ({ status: 500 }))); c.cargar();
    expect(c.puedeGuardar).toBeFalse();
  });
  it('rechaza una imagen inválida sin perder la imagen anterior', async () => {
    const c = TestBed.createComponent(PlantillasComponent).componentInstance; c.tipo='cotizacion'; c.ngOnInit(); c.config['logoBase64'] = 'anterior';
    const input = { files: [new File(['x'], 'archivo.svg', { type: 'image/svg+xml' })], value: 'archivo.svg' };
    await c.imagen('logoBase64', { target: input } as unknown as Event);
    expect(c.config['logoBase64']).toBe('anterior'); expect(c.error).toContain('PNG'); expect(input.value).toBe('');
  });
  it('ofrece logo SAE solo en informes y elimina su espacio de la cabecera al quitarlo', async () => {
    const f = TestBed.createComponent(PlantillasComponent); f.componentInstance.tipo='cotizacion'; f.detectChanges();
    const c = f.componentInstance;
    c.pestana = 'logo'; f.changeDetectorRef.markForCheck(); f.detectChanges();
    expect(f.nativeElement.textContent).not.toContain('Logo SAE (opcional)');
    await c.cambiar('informeResultados');
    c.pestana = 'logo'; c.config['logoSaeBase64'] = 'aW1hZ2Vu'; c.config['logoBase64'] = 'bG9nbw==';
    f.changeDetectorRef.markForCheck(); f.detectChanges();
    expect(f.nativeElement.querySelectorAll('input[type=file]').length).toBe(2);
    expect(f.nativeElement.querySelector('.vista-cabecera.con-sae')).not.toBeNull();
    expect(f.nativeElement.querySelector('img[alt="Logo SAE a la derecha"]')).not.toBeNull();
    (f.nativeElement.querySelector('.texto-peligro') as HTMLButtonElement).click(); f.detectChanges();
    expect(c.config['logoSaeBase64']).toBe('');
    expect(c.config['logoBase64']).toBe('bG9nbw==');
    expect(f.nativeElement.querySelector('.vista-cabecera.con-sae')).toBeNull();
    expect(f.nativeElement.querySelector('img[alt="Logo SAE a la derecha"]')).toBeNull();
    expect(c.modificado).toBeTrue();
  });
  it('guarda y activa una nueva versión con SAE y permite guardarlo vacío sin tocar los demás campos', async () => {
    const c = TestBed.createComponent(PlantillasComponent).componentInstance; c.tipo='cotizacion'; c.ngOnInit();
    await c.cambiar('informeResultados');
    const configOriginal = informe.configuracionJson;
    c.config['logoSaeBase64'] = 'aW1hZ2Vu'; c.config['logoBase64'] = 'bG9nbw==';
    api.crear.and.returnValue(of({ ...informe, id: 'i2' })); api.activar.and.returnValue(of({ ...informe, id: 'i2' }));
    await c.guardar();
    expect(api.crear).toHaveBeenCalledWith('informeResultados', 'Informe de resultados',
      jasmine.objectContaining({ logoSaeBase64: 'aW1hZ2Vu', logoBase64: 'bG9nbw==', contactoPie: 'Pie vigente' }));
    expect(api.activar).toHaveBeenCalledWith('i2');
    expect(informe.configuracionJson).toBe(configOriginal);
    c.config['logoSaeBase64'] = ''; await c.guardar();
    expect(api.crear.calls.mostRecent().args[2]['logoSaeBase64']).toBe('');
  });
  it('ofrece reemplazo sin quitar y bloquea guardar si se vacía una imagen fija de Solicitud o Cotización',async()=>{
    for(const tipo of ['solicitud','cotizacion'] as const){
      const base=tipo==='solicitud'?solicitud:actual;
      api.listar.and.returnValue(of([{...base,configuracionJson:JSON.stringify({...JSON.parse(base.configuracionJson),logoBase64:'bG9nbw==',firmaBase64:'ZmlybWE=',selloBase64:'c2VsbG8='})}]));
      const f=TestBed.createComponent(PlantillasComponent);const c=f.componentInstance;c.tipo=tipo;f.detectChanges();
      c.pestana='credenciales';f.changeDetectorRef.markForCheck();f.detectChanges();
      expect(f.nativeElement.textContent).toContain('Reemplazar firma institucional');
      expect(f.nativeElement.textContent).toContain('Reemplazar sello institucional');
      expect(f.nativeElement.textContent).not.toContain('Quitar de esta actualización');
      for(const campo of ['logoBase64','firmaBase64','selloBase64']){
        const anterior=c.config[campo];c.config[campo]='';expect(c.puedeGuardar).toBeFalse();await c.guardar();
        expect(api.crear).not.toHaveBeenCalled();c.config[campo]=anterior;
      }
      const input={files:[],value:''};await c.imagen('firmaBase64',{target:input} as unknown as Event);
      expect(c.config['firmaBase64']).toBe('ZmlybWE=');
      f.destroy();
    }
  });
});
