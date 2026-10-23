import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { InformesService } from './informes.service';

describe('InformesService', () => {
  let servicio: InformesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(InformesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta la bandeja y emite el informe de una orden', () => {
    servicio.listar().subscribe((items) => expect(items[0].numeroOrden).toBe('AL-2026-00001'));
    http.expectOne('/api/v1/informes').flush([{ ordenTrabajoId: 'ot-1', numeroOrden: 'AL-2026-00001', cantidadAnalisis: 1 }]);

    servicio.emitir('ot-1').subscribe((resultado) => expect(resultado.documentoId).toBe('doc-1'));
    const emitir = http.expectOne('/api/v1/informes/ot-1/emitir');
    expect(emitir.request.method).toBe('POST');
    emitir.flush({ ordenTrabajoId: 'ot-1', documentoId: 'doc-1', nombre: 'informe.pdf', sha256: 'a'.repeat(64), emitidoEn: '2026-10-23T00:00:00Z' });
  });

  it('solicita la vista previa y el documento final como PDF', () => {
    servicio.vistaPrevia('ot-1').subscribe((archivo) => expect(archivo.type).toBe('application/pdf'));
    http.expectOne('/api/v1/informes/ot-1/vista-previa').flush(new Blob([], { type: 'application/pdf' }));

    servicio.descargar('ot-1').subscribe((archivo) => expect(archivo.type).toBe('application/pdf'));
    http.expectOne('/api/v1/informes/ot-1/documento').flush(new Blob([], { type: 'application/pdf' }));
  });
});
