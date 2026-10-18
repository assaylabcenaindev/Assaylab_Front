import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ProcesosService } from './procesos.service';

describe('ProcesosService', () => {
  let servicio: ProcesosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(ProcesosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('normaliza filtros y pagina la búsqueda', () => {
    servicio.listar({ nombre: ' Cliente ', identificacion: '0912345678', numeroOrden: '2026-00001', page: 2 }).subscribe();
    const request = http.expectOne((req) => req.url === '/api/v1/procesos');
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('nombre')).toBe('Cliente');
    expect(request.request.params.get('identificacion')).toBe('0912345678');
    expect(request.request.params.get('numeroOrden')).toBe('2026-00001');
    expect(request.request.params.get('page')).toBe('2');
    request.flush({ items: [], page: 2, pageSize: 20, total: 0 });
  });

  it('reenvía con idempotencia explícita', () => {
    servicio.reenviar('cotizacion-1', 'reenvio-1').subscribe();
    const request = http.expectOne('/api/v1/cotizaciones/cotizacion-1/reenviar');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Idempotency-Key')).toBe('reenvio-1');
    expect(request.request.body).toEqual({});
    request.flush({ correoId: 'correo-1', cotizacionId: 'cotizacion-1' });
  });

  it('registra la confirmación administrativa con idempotencia', () => {
    const entrada = { pagado: true, fecha: '2026-10-18', referencia: 'TRANSF-1', observacion: 'Verificado' };
    servicio.registrarPago('2026-00001', entrada, 'pago-1').subscribe();
    const request = http.expectOne('/api/v1/procesos/2026-00001/pago');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Idempotency-Key')).toBe('pago-1');
    expect(request.request.body).toEqual(entrada);
    request.flush({ pagado: true });
  });
});
