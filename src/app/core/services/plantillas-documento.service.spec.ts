import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PlantillasDocumentoService } from './plantillas-documento.service';

describe('PlantillasDocumentoService', () => {
  let servicio: PlantillasDocumentoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        PlantillasDocumentoService,
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    servicio = TestBed.inject(PlantillasDocumentoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista los metadatos de todas las versiones', () => {
    servicio.listar().subscribe();
    const request = http.expectOne('/api/v1/plantillas-documento');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('crea una versión con configuración JSON controlada', () => {
    servicio.crear('Cotización prototipo V2', {
      organizacion: 'AssayLab',
      titulo: 'COTIZACIÓN',
      aviso: 'PROTOTIPO — NO VÁLIDO PARA EMISIÓN',
      colorPrimario: '#17365D',
      piePagina: 'Formato sujeto a validación del laboratorio.',
    }).subscribe();

    const request = http.expectOne('/api/v1/plantillas-documento');
    expect(request.request.method).toBe('POST');
    expect(request.request.body.nombre).toBe('Cotización prototipo V2');
    expect(JSON.parse(request.request.body.configuracionJson)).toEqual({
      organizacion: 'AssayLab',
      titulo: 'COTIZACIÓN',
      aviso: 'PROTOTIPO — NO VÁLIDO PARA EMISIÓN',
      colorPrimario: '#17365D',
      piePagina: 'Formato sujeto a validación del laboratorio.',
    });
    request.flush({});
  });

  it('activa una versión específica', () => {
    servicio.activar('plantilla-2').subscribe();
    const request = http.expectOne('/api/v1/plantillas-documento/plantilla-2/activar');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    request.flush({});
  });
});
