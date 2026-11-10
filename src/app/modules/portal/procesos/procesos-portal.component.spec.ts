import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PortalService } from '../../../core/services/portal.service';
import { ProcesosPortalComponent } from './procesos-portal.component';

describe('ProcesosPortalComponent', () => {
  let portal: jasmine.SpyObj<PortalService>;
  beforeEach(() => { portal = jasmine.createSpyObj<PortalService>('PortalService', ['listarProcesos']); TestBed.configureTestingModule({ imports: [ProcesosPortalComponent], providers: [provideZonelessChangeDetection(), provideRouter([]), { provide: PortalService, useValue: portal }] }); });
  it('muestra solo los procesos devueltos por el endpoint de la sesión', () => {
    portal.listarProcesos.and.returnValue(of([{ numeroOrden: '2026-0001', estado: 'Cotizada', creadoEn: '2026-10-01', actualizadoEn: '2026-10-02', cotizacionVigente: { id: 'c-1', numeroVersion: 1, estado: 'Emitida', total: 25 } }]));
    const fixture = TestBed.createComponent(ProcesosPortalComponent); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('2026-0001'); expect(fixture.nativeElement.textContent).toContain('$25.00');
  });
  it('expone un estado vacío y un error recuperable', () => {
    portal.listarProcesos.and.returnValue(of([])); const vacio = TestBed.createComponent(ProcesosPortalComponent); vacio.detectChanges(); expect(vacio.nativeElement.textContent).toContain('Aún no tienes procesos');
    portal.listarProcesos.and.returnValue(throwError(() => new Error())); const fallo = TestBed.createComponent(ProcesosPortalComponent); fallo.detectChanges(); expect(fallo.nativeElement.textContent).toContain('Reintentar'); expect(fallo.nativeElement.textContent).not.toContain('Aún no tienes procesos');
  });
});
