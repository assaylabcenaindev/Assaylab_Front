import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CatalogoComponent } from './catalogo.component';
import { AuthService } from '../../../core/services/auth.service';

describe('CatalogoComponent', () => {
  let fixture: ComponentFixture<CatalogoComponent>; let componente: CatalogoComponent; let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CatalogoComponent], providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(), { provide: AuthService, useValue: { tienePermiso: () => true } }] });
    fixture = TestBed.createComponent(CatalogoComponent); componente = fixture.componentInstance; http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  function cargar(): void {
    componente.cargar();
    http.expectOne('/api/v1/catalogo/analisis').flush([
      { id: 'a1', codigo: 'A-1', nombre: 'pH', precioVigente: 10, activo: true },
      { id: 'a2', codigo: 'B-2', nombre: 'Zinc', precioVigente: 35, activo: true }
    ]);
    http.expectOne('/api/v1/catalogo/listas-precio').flush([{ id: 'l1', nombre: 'Lista AssayLab', vigenteDesde: '2026-10-30', activa: true, cantidadPrecios: 2 }]);
  }
  it('carga la lista vigente con sus precios', () => { cargar(); expect(componente.analisis.length).toBe(2); expect(componente.listaActiva?.nombre).toBe('Lista AssayLab'); });
  it('filtra por código, nombre y rango de precio', () => { cargar(); componente.filtroNombre = 'zinc'; componente.precioMinimo = 30; componente.precioMaximo = 40; expect(componente.analisisFiltrados.map(x => x.id)).toEqual(['a2']); });
  it('la búsqueda principal encuentra coincidencias tanto en código como en descripción', () => {
    componente.analisis = [
      { id: 's1', codigo: 'Sodio', nombre: 'Sodio', precioVigente: 25, activo: true },
      { id: 's2', codigo: 'ClSo-Vol', nombre: 'Cloruro de Sodio/Sodio por Volumetría', precioVigente: 15, activo: true },
      { id: 'x1', codigo: 'ZnCuant', nombre: 'Zinc cuantitativo', precioVigente: 35, activo: true },
    ];
    componente.filtroCodigo = 'sodio';
    expect(componente.analisisFiltrados.map(x => x.id)).toEqual(['s1', 's2']);
  });
  it('pagina el catálogo sin saturar la vista', () => { componente.analisis = Array.from({ length: 30 }, (_, i) => ({ id: `${i}`, codigo: `C-${i}`, nombre: `Análisis ${i}`, precioVigente: i + 1, activo: true })); expect(componente.analisisPagina.length).toBe(25); componente.irPagina(2); expect(componente.analisisPagina.length).toBe(5); });
  it('crea un análisis sólo con código, descripción y precio sin IVA', () => {
    componente.analisisForm.setValue({ codigo: 'ACIDEZ', descripcion: 'Acidez', valorUnitarioSinIva: 15 }); componente.guardarAnalisis();
    const solicitud = http.expectOne('/api/v1/catalogo/analisis-basico'); expect(solicitud.request.method).toBe('POST'); expect(solicitud.request.body).toEqual({ codigo: 'ACIDEZ', descripcion: 'Acidez', valorUnitarioSinIva: 15 }); solicitud.flush({ id: 'a3' });
    http.expectOne('/api/v1/catalogo/analisis').flush([]); http.expectOne('/api/v1/catalogo/listas-precio').flush([]);
  });
  it('edita en un panel y exige confirmación antes de versionar', () => {
    componente.abrirEdicion({ id: 'a1', codigo: 'A-1', nombre: 'pH', precioVigente: 10, activo: true }); componente.edicionForm.patchValue({ valorUnitarioSinIva: 12 }); componente.solicitarConfirmacionEdicion();
    expect(componente.panelEdicionAbierto).toBeTrue(); expect(componente.confirmarEdicion).toBeTrue(); componente.guardarEdicion();
    const solicitud = http.expectOne('/api/v1/catalogo/analisis-basico/a1'); expect(solicitud.request.method).toBe('PUT'); solicitud.flush({ id: 'a1' }); http.expectOne('/api/v1/catalogo/analisis').flush([]); http.expectOne('/api/v1/catalogo/listas-precio').flush([]);
  });
  it('retira un análisis solo después de completar la confirmación doble', () => {
    const item = { id: 'a1', codigo: 'A-1', nombre: 'pH', precioVigente: 10, activo: true };
    componente.solicitarRetiro(item);
    http.expectNone('/api/v1/catalogo/analisis-basico/a1');

    componente.confirmarRetiro();

    const solicitud = http.expectOne('/api/v1/catalogo/analisis-basico/a1');
    expect(solicitud.request.method).toBe('DELETE');
    solicitud.flush(null);
    http.expectOne('/api/v1/catalogo/analisis').flush([]);
    http.expectOne('/api/v1/catalogo/listas-precio').flush([]);
    expect(componente.aviso).toContain('históricos');
  });
});
