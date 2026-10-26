import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PortalService } from '../../../core/services/portal.service';
import { InformesPortalComponent } from './informes-portal.component';

describe('InformesPortalComponent', () => {
  let fixture: ComponentFixture<InformesPortalComponent>;
  const portal = jasmine.createSpyObj<PortalService>('PortalService', ['listarInformes', 'descargarInforme']);

  beforeEach(async () => {
    portal.listarInformes.and.returnValue(of([{
      id: 'i-1', numeroOrden: 'AL-2026-00001', numeroVersion: 2,
      emitidoEn: '2026-10-23T12:00:00Z', documentoDisponible: true,
    }]));
    await TestBed.configureTestingModule({
      imports: [InformesPortalComponent],
      providers: [provideZonelessChangeDetection(), { provide: PortalService, useValue: portal }],
    }).compileComponents();
    fixture = TestBed.createComponent(InformesPortalComponent);
    fixture.detectChanges();
  });

  it('muestra sólo informes emitidos por el endpoint aislado del portal', () => {
    expect(fixture.nativeElement.textContent).toContain('AL-2026-00001');
    expect(fixture.nativeElement.textContent).toContain('Versión 2');
    expect(portal.listarInformes).toHaveBeenCalled();
  });
});
