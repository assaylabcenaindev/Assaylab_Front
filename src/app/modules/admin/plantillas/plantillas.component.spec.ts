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
    nombre: 'Cotización institucional',
    activa: true,
    version: 1,
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<PlantillasDocumentoService>(
      'PlantillasDocumentoService',
      ['listar', 'crear', 'activar', 'vistaPrevia'],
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
    expect(fixture.nativeElement.textContent).toContain('Cotización institucional');
    expect(fixture.nativeElement.textContent).toContain('Activa');
  });

  it('crea una versión con los campos controlados del formulario', () => {
    const componente = TestBed.createComponent(PlantillasComponent).componentInstance;
    const nueva = { ...inicial, id: 'plantilla-2', numeroVersion: 2, activa: false };
    api.crear.and.returnValue(of(nueva));
    componente.ngOnInit();

    componente.crear();

    expect(api.crear).toHaveBeenCalledWith('Cotización institucional', {
      organizacion: 'Laboratorio CENAIN AssayLab Cía. Ltda.',
      titulo: 'COTIZACIÓN',
      aviso: 'Documento generado por AssayLab.',
      subtitulo: 'Laboratorio de ensayo',
      colorPrimario: '#718700',
      piePagina: 'Laboratorio CENAIN AssayLab Cía. Ltda. · Quito, Ecuador',
      responsable: 'Responsable técnico',
      cargoResponsable: 'Responsable del laboratorio',
    }, 'cotizacion');
    expect(componente.aviso).toContain('V2');
  });
});
