import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PortalService } from '../../../core/services/portal.service';
import { VerificarInformeComponent } from './verificar-informe.component';

describe('VerificarInformeComponent', () => {
  let api: jasmine.SpyObj<PortalService>;
  beforeEach(() => {
    api = jasmine.createSpyObj('PortalService', ['verificarInforme']);
    TestBed.configureTestingModule({ imports: [VerificarInformeComponent], providers: [provideZonelessChangeDetection(), provideRouter([]),
      { provide: PortalService, useValue: api }, { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ token: 'codigo-de-prueba' }) } } }] });
  });
  it('verifica sin depender de una sesión y distingue PDF original y archivo modificado', async () => {
    const bytes = new TextEncoder().encode('PDF original');
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), x => x.toString(16).padStart(2, '0')).join('');
    api.verificarInforme.and.returnValue(of({ numeroInforme: '4474', numeroOrden: '2026-00001', numeroVersion: 1, cliente: 'Cliente sintético', emitidoEn: '2026-11-13T12:00:00Z', sha256: hash, estado: 'Emitido' }));
    const fixture = TestBed.createComponent(VerificarInformeComponent); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Informe final registrado y vigente');
    await fixture.componentInstance.comparar(new File([bytes], 'original.pdf', { type: 'application/pdf' }));
    expect(fixture.componentInstance.coincidencia).toBeTrue();
    await fixture.componentInstance.comparar(new File(['PDF modificado'], 'alterado.pdf', { type: 'application/pdf' }));
    expect(fixture.componentInstance.coincidencia).toBeFalse();
    expect(api.verificarInforme).toHaveBeenCalledTimes(1);
  });
  it('no presenta un código inválido o anulado como documento legítimo', () => {
    api.verificarInforme.and.returnValue(throwError(() => ({ status: 404 })));
    const fixture = TestBed.createComponent(VerificarInformeComponent); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se pudo confirmar este informe');
    expect(fixture.nativeElement.textContent).not.toContain('Informe final registrado y vigente');
  });
  it('identifica el QR de una vista previa sin consultar informes emitidos', () => {
    TestBed.overrideProvider(ActivatedRoute, { useValue: { snapshot: { paramMap: convertToParamMap({ token: 'vista-previa' }) } } });
    const fixture = TestBed.createComponent(VerificarInformeComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Vista previa interna');
    expect(fixture.nativeElement.querySelector('input[type="file"]')).toBeNull();
    expect(api.verificarInforme).not.toHaveBeenCalled();
  });
});
