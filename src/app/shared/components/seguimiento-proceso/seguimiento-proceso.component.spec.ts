import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SeguimientoProcesoComponent } from './seguimiento-proceso.component';
import { PortalSeguimiento } from '../../../core/models/portal.model';

describe('SeguimientoProcesoComponent', () => {
  it('muestra el porcentaje de análisis y aclara que aún falta emitir el informe', () => {
    TestBed.configureTestingModule({ imports: [SeguimientoProcesoComponent], providers: [provideZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(SeguimientoProcesoComponent);
    const seguimiento: PortalSeguimiento = { etapaActual: 'Informe', mensaje: 'En revisión técnica', responsable: 'Laboratorio', requiereAccionCliente: false, finalizado: false, actualizadoEn: '2026-11-13', etapas: [], analisis: { estado: 'Completado', total: 12, completados: 12, enCurso: 0, porcentaje: 100 }, hitos: [] };
    fixture.componentRef.setInput('seguimiento', seguimiento); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('12 de 12');
    expect(fixture.nativeElement.textContent).toContain('100% de los análisis');
    expect(fixture.nativeElement.textContent).toContain('todavía debe revisarse y emitirse');
    expect(fixture.nativeElement.textContent).not.toContain('Finalizado');
  });
});
