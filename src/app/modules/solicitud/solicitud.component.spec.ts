import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { SolicitudesService, SolicitudRespuesta } from '../../core/services/solicitudes.service';
import { SolicitudComponent } from './solicitud.component';

describe('SolicitudComponent', () => {
  let api: jasmine.SpyObj<SolicitudesService>;
  const persistida: SolicitudRespuesta = {
    id: '0199b4aa-1000-7000-8000-000000000002', numeroOrden: '2026-00001', estado: 'BORRADOR',
    clienteId: '0199b4aa-1000-7000-8000-000000000003',
    cliente: { id: '0199b4aa-1000-7000-8000-000000000003', identificacion: '0991234567001', razonSocial: 'Cliente persistido' },
    datosInforme: {}, entrega: {},
    tipoServicio: 'AGUA',
    casoEstudioId: '0199b4aa-1000-7000-8000-000000000004',
    muestras: [{ id: '0199b4aa-1000-7000-8000-000000000001', nombre: 'Muestra persistida' }],
    analisisIds: [], version: 4,
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<SolicitudesService>('SolicitudesService', ['casos', 'listar', 'obtener', 'crear', 'actualizar', 'validar', 'analisisPorCaso']);
    api.casos.and.returnValue(of([]));
    api.listar.and.returnValue(of({ items: [persistida], pagina: 1, tamano: 50, total: 1 }));
    api.obtener.and.returnValue(of(persistida));
    api.analisisPorCaso.and.returnValue(of([]));
    TestBed.configureTestingModule({
      imports: [SolicitudComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: SolicitudesService, useValue: api },
        { provide: AuthService, useValue: { tienePermiso: (permiso: string) => permiso === 'SOLICITUD_EDITAR' } },
      ],
    });
  });

  it('carga el listado persistente al iniciar', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.ngOnInit();
    expect(api.listar).toHaveBeenCalled();
    expect(componente.solicitudes[0].cliente.razonSocial).toBe('Cliente persistido');
  });

  it('separa creación y solicitudes guardadas en pestañas con páginas de veinte', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;

    componente.cambiarPestana('guardadas');

    expect(componente.pestanaActiva).toBe('guardadas');
    expect(api.listar).toHaveBeenCalledWith(1, 20, '', 'todas');
    expect(componente.totalSolicitudes).toBe(1);
  });

  it('abre el formulario al continuar un borrador guardado', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.pestanaActiva = 'guardadas';
    spyOn(window, 'scrollTo');

    componente.editar(persistida);

    expect(api.obtener).toHaveBeenCalledWith(persistida.id);
    expect(componente.pestanaActiva).toBe('crear');
    expect(componente.editando?.id).toBe(persistida.id);
    expect(componente.formulario.controls.cliente.controls.razonSocial.value).toBe('Cliente persistido');
  });

  it('envía el filtro de etapa al buscar solicitudes guardadas', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.filtro = '2026-00001';
    componente.grupoEstado = 'borradores';

    componente.buscar();

    expect(api.listar).toHaveBeenCalledWith(1, 20, '2026-00001', 'borradores');
  });

  it('conserva el UUID de la muestra al editar y actualizar', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.editar(persistida);
    api.actualizar.and.returnValue(of(persistida));
    componente.guardar();
    expect(api.actualizar).toHaveBeenCalledWith(persistida.id, 4, jasmine.objectContaining({
      casoEstudioId: persistida.casoEstudioId,
      muestras: [jasmine.objectContaining({ id: persistida.muestras[0].id })],
    }));
  });

  it('pide confirmación antes de descartar análisis por cambio de caso', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.formulario.controls.analisisIds.setValue(['analisis-1']);
    componente.formulario.controls.casoEstudioId.setValue('caso-nuevo');
    spyOn(window, 'confirm').and.returnValue(false);
    componente.cambiarCaso();
    expect(componente.seleccionados).toEqual(['analisis-1']);
    expect(componente.formulario.controls.casoEstudioId.value).toBe('');
    expect(api.analisisPorCaso).not.toHaveBeenCalled();
  });

  it('conserva la nueva versión devuelta por validar antes de editar', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.editar(persistida);
    api.validar.and.returnValue(of({ completa: false, faltantes: ['analisis'], version: 7 }));
    api.actualizar.and.returnValue(of({ ...persistida, version: 8 }));

    componente.validar();
    componente.guardar();

    expect(componente.faltantesLegibles).toEqual(['Al menos un análisis']);
    expect(api.actualizar).toHaveBeenCalledWith(persistida.id, 7, jasmine.any(Object));
  });

  it('copia facturación al informe sin vincular después ambos bloques', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.formulario.controls.cliente.patchValue({
      identificacion: '0991234567001', razonSocial: 'Facturación', email: 'factura@prueba.local', direccion: 'Dirección 1', telefono: '111', celular: '222',
    });

    componente.copiarFacturacionAlInforme();
    componente.formulario.controls.cliente.controls.razonSocial.setValue('Facturación editada');

    expect(componente.formulario.controls.datosInforme.controls.razonSocial.value).toBe('Facturación');
    expect(componente.formulario.controls.datosInforme.controls.telefono.value).toBe('111');
  });

  it('envía enums S09 como cadenas y omite fechas vacías', () => {
    const componente = TestBed.createComponent(SolicitudComponent).componentInstance;
    componente.formulario.controls.cliente.patchValue({ identificacion: '0991234567001', razonSocial: 'Cliente S09' });
    const muestra = componente.muestras.at(0);
    muestra.patchValue({ nombre: 'Producto', conservacion: 'refrigeracion' });
    muestra.get('superficie')?.patchValue({ aplica: true, tipo: 'inerte', descripcion: 'Mesa' });
    componente.formulario.controls.entrega.patchValue({ formaInforme: 'fisicoYDigital' });
    api.crear.and.returnValue(of(persistida));

    componente.guardar();

    const payload = api.crear.calls.mostRecent().args[0];
    expect(payload.entrega?.formaInforme).toBe('fisicoYDigital');
    expect(payload.muestras[0].conservacion).toBe('refrigeracion');
    expect(payload.muestras[0].superficie?.tipo).toBe('inerte');
    expect(payload.muestras[0].fechaElaboracion).toBeUndefined();
  });
});
