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
    cliente: { identificacion: '0991234567001', razonSocial: 'Cliente persistido' },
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
    componente.casoSeleccionado = 'caso-nuevo';
    spyOn(window, 'confirm').and.returnValue(false);
    componente.cambiarCaso();
    expect(componente.seleccionados).toEqual(['analisis-1']);
    expect(api.analisisPorCaso).not.toHaveBeenCalled();
  });
});
