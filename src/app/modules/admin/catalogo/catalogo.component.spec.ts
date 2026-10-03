import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CatalogoComponent } from './catalogo.component';

describe('CatalogoComponent', () => {
  let componente: CatalogoComponent; let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CatalogoComponent], providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()] });
    componente = TestBed.createComponent(CatalogoComponent).componentInstance; http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('carga análisis y listas desde los contratos de catálogo', () => {
    componente.cargar();
    http.expectOne('/api/v1/catalogo/analisis').flush([{ id: 'a1', codigo: 'A-1', nombre: 'pH', tipo: 'Fisicoquimico', metodoNorma: 'N', unidad: 'u', referencia: 'r', tieneFormula: false }]);
    http.expectOne('/api/v1/catalogo/listas-precio').flush([]);
    expect(componente.analisis.length).toBe(1); expect(componente.cargando).toBeFalse();
  });
  it('rechaza crear una lista con precios faltantes', () => {
    componente.analisis = [{ id: 'a1', codigo: 'A-1', nombre: 'pH', tipo: 'Fisicoquimico', metodoNorma: 'N', unidad: 'u', referencia: 'r', tieneFormula: false }];
    componente.listaForm.setValue({ nombre: 'Lista', vigenteDesde: '2026-10-03' }); componente.precios['a1'] = 0; componente.guardarLista();
    expect(componente.error).toContain('precio positivo'); http.expectNone('/api/v1/catalogo/listas-precio');
  });
});
