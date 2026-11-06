import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UsuariosComponent } from './usuarios.component';

describe('UsuariosComponent', () => {
  let componente: UsuariosComponent;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UsuariosComponent],
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()],
    });
    componente = TestBed.createComponent(UsuariosComponent).componentInstance;
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envía claveInicial al crear una cuenta y no incluye activo', () => {
    componente.formulario.setValue({
      nombre: 'Analista de prueba',
      email: 'analista@assaylab.local',
      roles: ['ANALISTA'],
      claveInicial: 'ClaveSegura!2026',
      activo: true,
    });

    componente.guardar();

    const solicitud = http.expectOne('/api/v1/usuarios');
    expect(solicitud.request.method).toBe('POST');
    expect(solicitud.request.body).toEqual({
      nombre: 'Analista de prueba',
      email: 'analista@assaylab.local',
      roles: ['ANALISTA'],
      claveInicial: 'ClaveSegura!2026',
    });
    expect(solicitud.request.body.activo).toBeUndefined();
    solicitud.flush({ id: '0199b4aa-1000-7000-8000-000000000001' });
    http.expectOne('/api/v1/usuarios').flush([]);
  });

  it('conserva activo del contrato al editar y lo envía explícitamente', () => {
    componente.editar({
      id: '0199b4aa-1000-7000-8000-000000000002',
      nombre: 'Cuenta deshabilitada',
      email: 'cuenta@assaylab.local',
      roles: ['AUDITOR'],
      activo: false,
      requiereCambioClave: false,
    });

    expect(componente.formulario.controls.activo.value).toBeFalse();
    componente.guardar();

    const solicitud = http.expectOne('/api/v1/usuarios/0199b4aa-1000-7000-8000-000000000002');
    expect(solicitud.request.method).toBe('PUT');
    expect(solicitud.request.body).toEqual({
      nombre: 'Cuenta deshabilitada',
      roles: ['AUDITOR'],
      activo: false,
    });
    solicitud.flush(null);
    http.expectOne('/api/v1/usuarios').flush([]);
  });

  it('elimina el acceso solo después de la confirmación doble y conserva el mensaje histórico', () => {
    const usuario = {
      id: '0199b4aa-1000-7000-8000-000000000003',
      nombre: 'Analista histórico',
      email: 'historico@assaylab.local',
      roles: ['ANALISTA'],
      activo: true,
      requiereCambioClave: false,
    };
    componente.solicitarRetiro(usuario);
    http.expectNone(`/api/v1/usuarios/${usuario.id}/deshabilitar`);

    componente.confirmarRetiro();

    const solicitud = http.expectOne(`/api/v1/usuarios/${usuario.id}/deshabilitar`);
    expect(solicitud.request.method).toBe('POST');
    solicitud.flush(null);
    http.expectOne('/api/v1/usuarios').flush([]);
    expect(componente.aviso).toContain('históricos');
  });
});
