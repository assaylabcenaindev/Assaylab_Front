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
  const zinc = { id: 'a2', codigo: 'B-2', nombre: 'Zinc', precioVigente: 35, activo: true };

  function responderPagina(items: typeof zinc[] = [], total = items.length): void {
    http.expectOne(req => req.url === '/api/v1/catalogo/analisis/pagina').flush({ items, total, valorTotal: 35 });
  }

  it('muestra los análisis y explica el IVA sin consultar el nombre interno de la lista', () => {
    fixture.detectChanges();
    const pagina = http.expectOne(req => req.url === '/api/v1/catalogo/analisis/pagina');
    expect(pagina.request.params.get('pagina')).toBe('1');
    pagina.flush({ items: [zinc], total: 1, valorTotal: 35 });
    expect(componente.cargando).toBeFalse();
    expect(componente.analisisPagina).toEqual([zinc]);
    fixture.detectChanges();
    const encabezado: HTMLElement = fixture.nativeElement.querySelector('.panel-title');
    expect(encabezado.querySelector('h2')?.textContent).toBe('Lista laboratorio de productos sin IVA');
    expect(encabezado.querySelector('p')?.textContent).toContain('El IVA se aplica al generar la cotización.');
    http.expectNone('/api/v1/catalogo/listas-precio/activa');
  });

  it('filtra en el servidor y conserva la página anterior durante la consulta', () => {
    componente.cargar();
    responderPagina([zinc], 35);
    componente.irPagina(2);
    const pagina = http.expectOne(req => req.url === '/api/v1/catalogo/analisis/pagina');
    expect(pagina.request.params.get('pagina')).toBe('2');
    expect(componente.analisisPagina).toEqual([zinc]);
    componente.filtroNombre = 'zinc';
    componente.precioMinimo = 30;
    componente.aplicarFiltros();
    expect(pagina.cancelled).toBeTrue();
    const filtro = http.expectOne(req => req.url === '/api/v1/catalogo/analisis/pagina');
    expect(filtro.request.params.get('nombre')).toBe('zinc');
    expect(filtro.request.params.get('minimo')).toBe('30');
    filtro.flush({ items: [zinc], total: 1, valorTotal: 35 });
  });

  it('crea un análisis sólo con código, descripción y precio sin IVA', () => {
    componente.analisisForm.setValue({ codigo: 'ACIDEZ', descripcion: 'Acidez', valorUnitarioSinIva: 15 }); componente.guardarAnalisis();
    const solicitud = http.expectOne('/api/v1/catalogo/analisis-basico'); expect(solicitud.request.method).toBe('POST'); expect(solicitud.request.body).toEqual({ codigo: 'ACIDEZ', descripcion: 'Acidez', valorUnitarioSinIva: 15 }); solicitud.flush({ id: 'a3' });
    responderPagina();
  });
  it('edita en un panel y exige confirmación antes de versionar', () => {
    componente.abrirEdicion({ id: 'a1', codigo: 'A-1', nombre: 'pH', precioVigente: 10, activo: true }); componente.edicionForm.patchValue({ valorUnitarioSinIva: 12 }); componente.solicitarConfirmacionEdicion();
    expect(componente.panelEdicionAbierto).toBeTrue(); expect(componente.confirmarEdicion).toBeTrue(); componente.guardarEdicion();
    const solicitud = http.expectOne('/api/v1/catalogo/analisis-basico/a1'); expect(solicitud.request.method).toBe('PUT'); solicitud.flush({ id: 'a1' }); responderPagina();
  });
  it('retira un análisis solo después de completar la confirmación doble', () => {
    const item = { id: 'a1', codigo: 'A-1', nombre: 'pH', precioVigente: 10, activo: true };
    componente.solicitarRetiro(item);
    http.expectNone('/api/v1/catalogo/analisis-basico/a1');

    componente.confirmarRetiro();

    const solicitud = http.expectOne('/api/v1/catalogo/analisis-basico/a1');
    expect(solicitud.request.method).toBe('DELETE');
    solicitud.flush(null);
    responderPagina();
    expect(componente.aviso).toContain('históricos');
  });
});
