import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OrdenesTrabajoService } from './ordenes-trabajo.service';

describe('OrdenesTrabajoService', () => {
  let servicio: OrdenesTrabajoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(OrdenesTrabajoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta las bandejas y toma una orden con rutas versionadas', () => {
    servicio.listarGeneral().subscribe((items) => expect(items).toEqual([]));
    http.expectOne('/api/v1/ot/bandeja-general').flush([]);

    servicio.listarPersonal('editables').subscribe((items) => expect(items).toEqual([]));
    const personal = http.expectOne((req) => req.url === '/api/v1/ot/bandeja-personal');
    expect(personal.request.params.get('estado')).toBe('editables');
    personal.flush([]);

    servicio.tomar('ot-1').subscribe((asignacion) => expect(asignacion.ordenTrabajoId).toBe('ot-1'));
    const tomar = http.expectOne('/api/v1/ot/ot-1/tomar');
    expect(tomar.request.method).toBe('POST');
    tomar.flush({ id: 'a-1', ordenTrabajoId: 'ot-1', usuarioId: 'u-1', nombreAnalista: 'Ana', tomadaEn: '2026-10-19T00:00:00Z' });

    servicio.enviarAInforme('ot-1').subscribe((orden) => expect(orden.estado).toBe('EnviadaAInforme'));
    const cerrar = http.expectOne('/api/v1/ot/ot-1/enviar-a-informe');
    expect(cerrar.request.method).toBe('POST');
    cerrar.flush({ id: 'ot-1', estado: 'EnviadaAInforme', analistasAsignados: [], analisis: [] });
  });
});
