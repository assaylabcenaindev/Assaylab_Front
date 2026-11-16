import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PortalService } from '../../../core/services/portal.service';
import { InformesPortalComponent } from './informes-portal.component';

describe('InformesPortalComponent', () => {
  let fixture: ComponentFixture<InformesPortalComponent>;
  const portal = jasmine.createSpyObj<PortalService>('PortalService', [
    'paginaInformes', 'descargarInforme', 'paginaHistoricos', 'descargarInformeHistorico',
  ]);

  beforeEach(async () => {
    portal.paginaInformes.and.returnValue(of({ items: [{
      id: 'i-1', numeroOrden: 'AL-2026-00001', numeroVersion: 2,
      emitidoEn: '2026-10-23T12:00:00Z', documentoDisponible: true,
    }], pagina: 1, haySiguiente: false }));
    portal.paginaHistoricos.and.returnValue(of({ items: [{
      id: 'h-1', numeroOriginal: 'LAB-001', fechaEmisionOriginal: '2026-03-01', muestra: 'Agua',
    }], pagina: 1, haySiguiente: false }));
    await TestBed.configureTestingModule({
      imports: [InformesPortalComponent],
      providers: [provideZonelessChangeDetection(), provideRouter([]), { provide: PortalService, useValue: portal }],
    }).compileComponents();
    fixture = TestBed.createComponent(InformesPortalComponent);
    fixture.detectChanges();
  });

  it('muestra sólo informes emitidos por el endpoint aislado del portal', () => {
    expect(fixture.nativeElement.textContent).toContain('AL-2026-00001');
    expect(fixture.nativeElement.textContent).toContain('Versión 2');
    expect(portal.paginaInformes).toHaveBeenCalled();
  });

  it('distingue el PDF original histórico del informe emitido por la plataforma', () => {
    expect(fixture.nativeElement.textContent).toContain('LAB-001');
    expect(fixture.nativeElement.textContent).toContain('Original histórico');
    expect(portal.paginaHistoricos).toHaveBeenCalled();
  });

  it('distingue una lista vacía de un fallo real de carga', () => {
    portal.paginaInformes.and.returnValue(of({ items: [], pagina: 1, haySiguiente: false }));
    portal.paginaHistoricos.and.returnValue(of({ items: [], pagina: 1, haySiguiente: false }));
    const vacio = TestBed.createComponent(InformesPortalComponent);
    vacio.detectChanges();
    expect(vacio.nativeElement.textContent).toContain('Aún no tienes informes emitidos');
    expect(vacio.nativeElement.textContent).toContain('No hay informes históricos asociados');

    portal.paginaInformes.and.returnValue(throwError(() => new Error('sin conexión')));
    const fallo = TestBed.createComponent(InformesPortalComponent);
    fallo.detectChanges();
    expect(fallo.nativeElement.textContent).toContain('No pudimos cargar tus informes');
    expect(fallo.nativeElement.textContent).not.toContain('Aún no tienes informes emitidos');
  });
});
