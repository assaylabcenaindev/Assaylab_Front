import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import { SolicitudRespuesta, SolicitudesService } from '../../core/services/solicitudes.service';
import { DatosMuestraComponent } from './datos-muestra.component';

describe('DatosMuestraComponent', () => {
  let api: jasmine.SpyObj<SolicitudesService>;
  let permitido: boolean;
  let confirmacion: jasmine.SpyObj<ConfirmacionService>;
  const solicitud = (): SolicitudRespuesta => ({
    id: 'sol-sintetica', numeroOrden: 'SINTETICA', estado: 'COTIZADA', version: 3,
    clienteId: 'cli', cliente: { id: 'cli', identificacion: '0991234567001', razonSocial: 'Sintético' },
    datosInforme: {}, entrega: {}, analisisIds: ['a'],
    muestras: [{ id: 'm', nombre: 'Producto', cantidad: '4 unidades', descripcion: 'Descripción' }],
  });
  beforeEach(() => {
    permitido = true;
    api = jasmine.createSpyObj('SolicitudesService', ['actualizarTrazabilidad', 'obtener', 'datosMuestraOrden', 'actualizarMuestraOrden']);
    api.obtener.and.returnValue(of(solicitud()));
    api.datosMuestraOrden.and.returnValue(of({ ...solicitud(), puedeEditar: true, puedeResultados: true }));
    confirmacion = jasmine.createSpyObj('ConfirmacionService', ['confirmar']);
    confirmacion.confirmar.and.resolveTo(true);
    TestBed.configureTestingModule({
      imports: [DatosMuestraComponent],
      providers: [provideZonelessChangeDetection(),
        { provide: SolicitudesService, useValue: api },
        { provide: ConfirmacionService, useValue: confirmacion },
        { provide: AuthService, useValue: { tienePermiso: () => permitido } }],
    });
  });
  it('carga solo descriptivos y no copia cantidad prevista como declaración ni encontrado', () => {
    const c = TestBed.createComponent(DatosMuestraComponent).componentInstance;
    c.solicitud = solicitud();
    c.ngOnChanges();
    expect(c.permitido).toBeTrue();
    expect(c.muestras[0].contenidoDeclarado).toBeUndefined();
    expect(c.muestras[0].contenidoEncontrado).toBeUndefined();
    expect(c.muestras[0].descripcion).toBe('Descripción');
  });
  it('guarda con versión y renueva la concurrencia sin enviar campos comerciales', () => {
    const c = TestBed.createComponent(DatosMuestraComponent).componentInstance;
    c.solicitud = solicitud();
    c.ngOnChanges();
    c.cambiar(0, 'descripcion', 'Descripción corregida');
    api.actualizarTrazabilidad.and.returnValue(of({ ...solicitud(), version: 4 }));
    c.guardar();
    expect(api.actualizarTrazabilidad).toHaveBeenCalledWith('sol-sintetica', 3, [
      { muestraId: 'm', descripcion: 'Descripción corregida' },
    ]);
    expect(c.solicitud.version).toBe(4);
    expect(c.modificado).toBeFalse();
  });
  it('reserva los cuatro campos de recepción exclusivamente a OT y preserva legados', async () => {
    const fixture = TestBed.createComponent(DatosMuestraComponent);
    const c = fixture.componentInstance;
    const origen = solicitud();
    Object.assign(origen.muestras[0], { temperaturaRecepcion: 'Ambiente', condicionesRecepcion: 'Dato histórico preservado' });
    api.datosMuestraOrden.and.returnValue(of({ ...origen, puedeEditar: true, puedeResultados: false }));
    fixture.componentRef.setInput('ordenId', 'ot-1');
    fixture.detectChanges();
    await c.cambiarSeccion('recepcion');
    fixture.detectChanges();
    expect(c.campos.some(campo => campo.clave === 'condicionesRecepcion')).toBeFalse();
    expect(fixture.nativeElement.textContent).not.toContain('Observaciones de recepción');
    expect(fixture.nativeElement.textContent).toContain('TEMPERATURA');
    await fixture.whenStable();
    expect(c.muestras[0].temperaturaRecepcion).toBe('Ambiente');
    const selector: HTMLSelectElement = fixture.nativeElement.querySelector('app-temperatura-recepcion select');
    expect(selector.value).toBe('Ambiente');
    selector.value = 'Refrigeración';
    selector.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    api.actualizarMuestraOrden.and.returnValue(of({ ...origen, version: 4, puedeEditar: true }));
    c.guardar();
    const enviada = api.actualizarMuestraOrden.calls.mostRecent().args[3][0];
    expect(enviada.temperaturaRecepcion).toBe('Refrigeración');
    expect(enviada.condicionesRecepcion).toBeUndefined();
    expect(origen.muestras[0].condicionesRecepcion).toBe('Dato histórico preservado');
    expect(api.actualizarTrazabilidad).not.toHaveBeenCalled();
    expect(c.campos.map(x => x.clave)).toEqual(['temperaturaRecepcion', 'contenidoDeclarado', 'contenidoEncontrado', 'tipoEnvase']);
  });
  it('cotización no muestra ni envía recepción ni fechas automáticas', () => {
    const fixture = TestBed.createComponent(DatosMuestraComponent);
    const c = fixture.componentInstance;
    c.solicitud = solicitud();
    c.ngOnChanges();
    fixture.detectChanges();
    expect(c.campos.some(x => x.clave === 'temperaturaRecepcion')).toBeFalse();
    expect(fixture.nativeElement.querySelector('textarea[maxlength="150"]')).toBeNull();
    c.cambiar(0, 'contenidoEncontrado', 'Intento fuera de sección');
    expect(c.modificado).toBeFalse();
  });
  it('mantiene una temperatura medida guardada al abrir la orden', async () => {
    const fixture = TestBed.createComponent(DatosMuestraComponent);
    const c = fixture.componentInstance;
    const origen = solicitud();
    origen.muestras[0].temperaturaRecepcion = '7,5 °C';
    api.datosMuestraOrden.and.returnValue(of({ ...origen, puedeEditar: true }));
    fixture.componentRef.setInput('ordenId', 'ot-1');
    fixture.detectChanges();
    await c.cambiarSeccion('recepcion');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(c.muestras[0].temperaturaRecepcion).toBe('7,5 °C');
    const campo: HTMLElement = fixture.nativeElement.querySelector('app-temperatura-recepcion');
    expect(campo.querySelector('select')?.selectedOptions[0]?.textContent).toContain('valor medido');
    expect(campo.querySelector('input')?.value).toBe('7,5 °C');
    expect(c.modificado).toBeFalse();
  });
  it('guarda solo identificación en OT sin arrastrar recepción u organolépticos', () => {
    const c = TestBed.createComponent(DatosMuestraComponent).componentInstance;
    c.ordenId = 'ot-1';
    c.ngOnChanges();
    c.cambiar(0, 'fechaElaboracion', '2026-09');
    api.actualizarMuestraOrden.and.returnValue(of({ ...solicitud(), version: 4, puedeEditar: true }));
    c.guardar();
    const args = api.actualizarMuestraOrden.calls.mostRecent().args;
    expect(args.slice(0, 3)).toEqual(['ot-1', 'identificacion', 3]);
    expect(args[3][0]).toEqual({ muestraId: 'm', descripcion: 'Descripción', fechaElaboracion: '2026-09' });
  });
  it('confirma antes de descartar una sección y conserva el cambio al cancelar', async () => {
    const c = TestBed.createComponent(DatosMuestraComponent).componentInstance;
    c.ordenId = 'ot-1'; c.ngOnChanges();
    c.cambiar(0, 'lote', '002');
    confirmacion.confirmar.and.resolveTo(false);
    await c.cambiarSeccion('recepcion');
    expect(c.seccion).toBe('identificacion');
    expect(c.muestras[0].lote).toBe('002');
    confirmacion.confirmar.and.resolveTo(true);
    await c.cambiarSeccion('recepcion');
    expect(c.seccion).toBe('recepcion');
    expect(c.modificado).toBeFalse();
  });
  it('no permite guardar resultados con permisos exclusivamente administrativos', async () => {
    const c = TestBed.createComponent(DatosMuestraComponent).componentInstance;
    api.datosMuestraOrden.and.returnValue(of({ ...solicitud(), puedeEditar: true, puedeResultados: false }));
    c.ordenId = 'ot-1'; c.ngOnChanges();
    await c.cambiarSeccion('organolepticos');
    c.cambiarOrganolepticos(0, { color: 'Blanco' });
    c.guardar();
    expect(c.modificado).toBeFalse();
    expect(api.actualizarMuestraOrden).not.toHaveBeenCalled();
  });
  it('conserva cambios ante conflicto y no guarda sin permiso ni después de finalizar', () => {
    const c = TestBed.createComponent(DatosMuestraComponent).componentInstance;
    c.solicitud = solicitud();
    c.ngOnChanges();
    c.cambiar(0, 'lote', '001');
    api.actualizarTrazabilidad.and.returnValue(throwError(() => ({ status: 412 })));
    c.guardar();
    expect(c.modificado).toBeTrue();
    expect(c.mensaje).toContain('otra sesión');
    api.actualizarTrazabilidad.calls.reset();
    permitido = false;
    c.guardar();
    expect(api.actualizarTrazabilidad).not.toHaveBeenCalled();
    permitido = true;
    c.solicitud.estado = 'FINALIZADA';
    expect(c.permitido).toBeFalse();
  });
});
