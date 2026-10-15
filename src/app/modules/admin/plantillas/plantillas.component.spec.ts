import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import {
  PlantillaDocumentoRespuesta,
  PlantillasDocumentoService,
} from '../../../core/services/plantillas-documento.service';
import { PlantillasComponent } from './plantillas.component';

describe('PlantillasComponent', () => {
  let api: jasmine.SpyObj<PlantillasDocumentoService>;
  const inicial: PlantillaDocumentoRespuesta = {
    id: 'plantilla-1',
    tipo: 'cotizacion',
    numeroVersion: 1,
    nombre: 'Cotización prototipo',
    activa: true,
    version: 1,
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<PlantillasDocumentoService>(
      'PlantillasDocumentoService',
      ['listar', 'crear', 'activar'],
    );
    api.listar.and.returnValue(of([inicial]));
    TestBed.configureTestingModule({
      imports: [PlantillasComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: PlantillasDocumentoService, useValue: api },
      ],
    });
  });

  it('lista las versiones y distingue la activa', () => {
    const fixture = TestBed.createComponent(PlantillasComponent);
    fixture.detectChanges();

    expect(api.listar).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Cotización prototipo');
    expect(fixture.nativeElement.textContent).toContain('Activa');
  });

  it('crea una versión con los campos controlados del formulario', () => {
    const componente = TestBed.createComponent(PlantillasComponent).componentInstance;
    const nueva = { ...inicial, id: 'plantilla-2', numeroVersion: 2, activa: false };
    api.crear.and.returnValue(of(nueva));
    componente.ngOnInit();

    componente.crear();

    expect(api.crear).toHaveBeenCalledWith('Cotización prototipo', {
      organizacion: 'AssayLab',
      titulo: 'COTIZACIÓN',
      aviso: 'PROTOTIPO — NO VÁLIDO PARA EMISIÓN',
      colorPrimario: '#17365D',
      piePagina: 'Formato sujeto a validación del laboratorio.',
    });
    expect(componente.aviso).toContain('V2');
  });
});
