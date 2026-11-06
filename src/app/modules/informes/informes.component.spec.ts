import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { InformeHistoricoResumen, InformesService } from '../../core/services/informes.service';
import { InformesComponent } from './informes.component';

describe('InformesComponent', () => {
  const historico: InformeHistoricoResumen = {
    id: 'historico-1', numeroOriginal: 'HIST-001', fechaEmisionOriginal: '2026-01-01',
    muestra: 'Muestra de prueba', clienteId: 'cliente-1', clienteNombre: 'Cliente de prueba',
    clienteEmail: 'cliente@example.com',
    identificacionSimulada: true, datosVerificados: true, pdfSha256: 'abc',
  };

  it('retira la verificación al editar un resultado histórico', async () => {
    const api = jasmine.createSpyObj<InformesService>('InformesService', [
      'listar', 'listarHistoricos', 'listarClientesHistoricos', 'obtenerHistorico',
      'listarRevisionesHistoricas', 'guardarTranscripcionHistorica',
    ]);
    api.listar.and.returnValue(of([]));
    api.listarHistoricos.and.returnValue(of([historico]));
    api.listarClientesHistoricos.and.returnValue(of([]));
    api.obtenerHistorico.and.returnValue(of({
      id: historico.id, numeroOriginal: historico.numeroOriginal,
      fechaEmisionOriginal: historico.fechaEmisionOriginal, muestra: historico.muestra,
      clienteId: historico.clienteId, datosVerificados: true, pdfSha256: historico.pdfSha256,
      datosTranscritosJson: JSON.stringify({ observaciones: '', resultados: [
        { parametro: 'pH', valor: '7', unidad: '', metodo: '', referencia: '' },
      ] }),
    }));
    api.listarRevisionesHistoricas.and.returnValue(of([]));
    const auth = { tienePermiso: (permiso: string) => permiso === 'DOCUMENTOS_REFERENCIA_GESTIONAR' };
    await TestBed.configureTestingModule({
      imports: [InformesComponent],
      providers: [provideZonelessChangeDetection(),
        { provide: InformesService, useValue: api }, { provide: AuthService, useValue: auth }],
    }).compileComponents();

    const fixture = TestBed.createComponent(InformesComponent);
    fixture.componentInstance.vista = 'finales';
    fixture.detectChanges();
    const contenido = fixture.nativeElement.textContent as string;
    expect(contenido).toContain('Todos los informes finales');
    expect(contenido).not.toContain('Registrar cliente del informe');
    expect(contenido).not.toContain('Importar PDF original');
    fixture.componentInstance.editarHistorico(historico);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.transcripcionVerificada).toBeTrue();

    const valor = fixture.nativeElement.querySelector('.historical-result label:nth-child(2) input') as HTMLInputElement;
    valor.value = '8';
    valor.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.transcripcionVerificada).toBeFalse();
    expect(fixture.nativeElement.querySelector('input[name="transcripcionVerificada"]').checked).toBeFalse();
    expect(api.guardarTranscripcionHistorica).not.toHaveBeenCalled();
  });
});
