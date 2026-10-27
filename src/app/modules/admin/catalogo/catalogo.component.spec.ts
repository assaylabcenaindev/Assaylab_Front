import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CatalogoComponent } from './catalogo.component';
import { AuthService } from '../../../core/services/auth.service';

describe('CatalogoComponent', () => {
  let fixture: ComponentFixture<CatalogoComponent>; let componente: CatalogoComponent; let http: HttpTestingController;
  let permisos = new Set(['CATALOGO_GESTIONAR', 'PRECIOS_GESTIONAR']);
  beforeEach(() => {
    permisos = new Set(['CATALOGO_GESTIONAR', 'PRECIOS_GESTIONAR']);
    TestBed.configureTestingModule({ imports: [CatalogoComponent], providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(), { provide: AuthService, useValue: { tienePermiso: (permiso: string) => permisos.has(permiso) } }] });
    fixture = TestBed.createComponent(CatalogoComponent); componente = fixture.componentInstance; http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('carga análisis y listas desde los contratos de catálogo', () => {
    componente.cargar();
    http.expectOne('/api/v1/catalogo/analisis').flush([{ id: 'a1', codigo: 'A-1', nombre: 'pH', tipo: 'Fisicoquimico', metodoNorma: 'N', unidad: 'u', referencia: 'r', tieneFormula: false, activo: true }]);
    http.expectOne('/api/v1/catalogo/listas-precio').flush([]);
    expect(componente.analisis.length).toBe(1); expect(componente.cargando).toBeFalse();
  });
  it('abandona la vista de carga al completar las respuestas en modo zoneless', async () => {
    fixture.detectChanges();
    http.expectOne('/api/v1/catalogo/analisis').flush([{ id: 'a1', codigo: 'A-1', nombre: 'pH', tipo: 'Fisicoquimico', metodoNorma: 'N', unidad: 'u', referencia: 'r', tieneFormula: false, activo: true }]);
    http.expectOne('/api/v1/catalogo/listas-precio').flush([]);
    await fixture.whenStable();
    fixture.detectChanges();
    const contenido = fixture.nativeElement.textContent as string;
    expect(contenido).not.toContain('Cargando catálogo');
    expect(contenido).toContain('Nuevo análisis');
    expect(contenido).toContain('pH');
  });
  it('rechaza crear una lista con precios faltantes', () => {
    componente.analisis = [{ id: 'a1', codigo: 'A-1', nombre: 'pH', tipo: 'Fisicoquimico', metodoNorma: 'N', unidad: 'u', referencia: 'r', tieneFormula: false, activo: true }];
    componente.listaForm.setValue({ nombre: 'Lista', vigenteDesde: '2026-10-03' }); componente.precios['a1'] = 0; componente.guardarLista();
    expect(componente.error).toContain('precio positivo'); http.expectNone('/api/v1/catalogo/listas-precio');
  });
  it('no exige precio a un análisis pendiente al crear una lista comercial', () => {
    const base = { codigo: 'A-1', nombre: 'pH', tipo: 'Fisicoquimico' as const,
      metodoNorma: 'N', unidad: 'u', referencia: 'r', tieneFormula: false };
    componente.analisis = [{ ...base, id: 'a1', activo: true },
      { ...base, id: 'a2', codigo: 'P-2', activo: false }];
    componente.listaForm.setValue({ nombre: 'Lista', vigenteDesde: '2026-10-27' });
    componente.precios['a1'] = 12;
    componente.guardarLista();
    const peticion = http.expectOne('/api/v1/catalogo/listas-precio');
    expect(peticion.request.body.precios).toEqual([{ analisisId: 'a1', precio: 12 }]);
    peticion.flush({ id: 'lista-1' });
    http.expectOne('/api/v1/catalogo/listas-precio').flush([]);
  });
  it('separa las capacidades de catálogo y precios por permiso', () => {
    permisos = new Set(['CATALOGO_GESTIONAR']);
    expect(componente.puedeGestionarCatalogo).toBeTrue();
    expect(componente.puedeGestionarPrecios).toBeFalse();
    componente.cargar();
    http.expectOne('/api/v1/catalogo/analisis').flush([]);
    http.expectOne('/api/v1/catalogo/listas-precio').flush([]);
  });
});
