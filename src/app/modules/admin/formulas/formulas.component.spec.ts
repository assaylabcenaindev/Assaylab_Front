import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { FormulaVersionRespuesta, FormulasService } from '../../../core/services/formulas.service';
import { FormulasComponent } from './formulas.component';

describe('FormulasComponent', () => {
  let api: jasmine.SpyObj<FormulasService>;
  let http: HttpTestingController;
  const version: FormulaVersionRespuesta = {
    id: 'formula-1', analisisId: 'analisis-1', numeroVersion: 1,
    expresion: 'masa / volumen', unidadResultado: 'g/mL', escalaResultado: 4,
    estado: 'borrador',
    variables: [
      { nombre: 'masa', etiqueta: 'Masa', unidad: 'g', tipo: 'decimal' },
      { nombre: 'volumen', etiqueta: 'Volumen', unidad: 'mL', tipo: 'decimal' },
    ],
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<FormulasService>('FormulasService', ['listar', 'crear', 'probar', 'activar']);
    api.listar.and.returnValue(of([version]));
    TestBed.configureTestingModule({
      imports: [FormulasComponent],
      providers: [
        provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(),
        { provide: FormulasService, useValue: api },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('muestra solo análisis configurados con fórmula y carga sus versiones', () => {
    const fixture = TestBed.createComponent(FormulasComponent);
    fixture.detectChanges();
    http.expectOne('/api/v1/catalogo/analisis').flush([
      { id: 'analisis-1', codigo: 'DEN-01', nombre: 'Densidad', unidad: 'g/mL', tieneFormula: true },
      { id: 'analisis-2', codigo: 'DIR-01', nombre: 'Valor directo', unidad: 'mg', tieneFormula: false },
    ]);
    fixture.componentInstance.formulario.controls.analisisId.setValue('analisis-1');
    fixture.componentInstance.seleccionarAnalisis();
    expect(fixture.componentInstance.analisis.length).toBe(1);
    expect(api.listar).toHaveBeenCalledWith('analisis-1');
  });

  it('rechaza símbolos duplicados sin llamar al servidor', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    componente.formulario.patchValue({ analisisId: 'analisis-1', expresion: 'masa + masa', unidadResultado: 'g' });
    componente.variables.at(0).patchValue({ nombre: 'masa', etiqueta: 'Masa 1', unidad: 'g' });
    componente.agregarVariable();
    componente.variables.at(1).patchValue({ nombre: 'MASA', etiqueta: 'Masa 2', unidad: 'g' });
    componente.crear();
    expect(componente.error).toContain('único');
    expect(api.crear).not.toHaveBeenCalled();
  });

  it('prueba una versión exclusivamente mediante la API', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    api.probar.and.returnValue(of({ resultado: '2.5000', unidad: 'g/mL', formulaVersionId: version.id }));
    componente.prepararPrueba(version);
    componente.actualizarValor('masa', '5.0');
    componente.actualizarValor('volumen', '2.0');
    componente.probar();
    expect(api.probar).toHaveBeenCalledWith(version.id, { masa: '5.0', volumen: '2.0' });
    expect(componente.resultadoPrueba).toBe('2.5000 g/mL');
  });

  it('carga una versión como base sin modificar el registro histórico', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;

    componente.usarComoBase(version);

    expect(componente.versionBase).toBe(1);
    expect(componente.formulario.controls.expresion.value).toBe('masa / volumen');
    expect(componente.variables.getRawValue()).toEqual(version.variables);
    expect(componente.aviso).toContain('versión nueva');
  });
});
