import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NotificacionesService } from './notificaciones.service';

describe('NotificacionesService', () => {
  let servicio: NotificacionesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(NotificacionesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta la bandeja y marca una notificación como leída', () => {
    servicio.listar(true).subscribe((bandeja) => expect(bandeja.totalNoLeidas).toBe(1));
    const consulta = http.expectOne('/api/v1/notificaciones?noLeidas=true');
    consulta.flush({ items: [], totalNoLeidas: 1 });

    servicio.marcarLeida('notificacion-1').subscribe();
    const lectura = http.expectOne('/api/v1/notificaciones/notificacion-1/leer');
    expect(lectura.request.method).toBe('POST');
    lectura.flush(null);
  });
});
