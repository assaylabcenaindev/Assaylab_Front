import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UsuariosComponent } from './usuarios.component';
import { AuthService } from '../../../core/services/auth.service';

describe('UsuariosComponent', () => {
  let componente: UsuariosComponent;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UsuariosComponent],
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { tienePermiso: () => true } }],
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
    http.expectOne(req => req.url === '/api/v1/usuarios/pagina').flush({ items: [], total: 0 });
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
    http.expectOne(req => req.url === '/api/v1/usuarios/pagina').flush({ items: [], total: 0 });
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
    http.expectOne(req => req.url === '/api/v1/usuarios/pagina').flush({ items: [], total: 0 });
    expect(componente.aviso).toContain('históricos');
  });

  it('elimina físicamente un usuario solo después de solicitar la confirmación doble', () => {
    const usuario = {
      id: '0199b4aa-1000-7000-8000-000000000004',
      nombre: 'Cuenta creada por error',
      email: 'error@assaylab.local',
      roles: ['ANALISTA'],
      activo: true,
      requiereCambioClave: false,
    };
    componente.solicitarEliminacion(usuario);
    http.expectNone(`/api/v1/usuarios/${usuario.id}`);

    componente.confirmarEliminacion();

    const solicitud = http.expectOne(`/api/v1/usuarios/${usuario.id}`);
    expect(solicitud.request.method).toBe('DELETE');
    solicitud.flush(null);
    http.expectOne(req => req.url === '/api/v1/usuarios/pagina').flush({ items: [], total: 0 });
    expect(componente.aviso).toContain('definitivamente');
  });

  it('explica cuando el servidor bloquea el borrado por historial relacionado', () => {
    const usuario = {
      id: '0199b4aa-1000-7000-8000-000000000005',
      nombre: 'Cuenta con historial',
      email: 'historial@assaylab.local',
      roles: ['CLIENTE'],
      activo: true,
      requiereCambioClave: false,
    };
    componente.solicitarEliminacion(usuario);
    componente.confirmarEliminacion();

    const solicitud = http.expectOne(`/api/v1/usuarios/${usuario.id}`);
    solicitud.flush(
      { title: 'El usuario tiene historial relacionado.', detail: 'Utiliza Eliminar acceso para conservar los registros.' },
      { status: 409, statusText: 'Conflict' },
    );

    expect(componente.error).toContain('Eliminar acceso');
    expect(componente.usuarioEliminacion).toBeNull();
  });

  it('carga la guía de roles desde los permisos efectivos del backend', () => {
    componente.cargarGuiaRoles();
    const solicitud = http.expectOne('/api/v1/usuarios/roles');
    solicitud.flush([{
      codigo: 'DIRECCION_TECNICA',
      nombre: 'Dirección Técnica',
      proposito: 'Responsabilidad técnica institucional.',
      puede: ['Autorizar informes finales'],
      noPuede: ['Usar la firma de otra persona'],
      permisos: ['INFORME_AUTORIZAR', 'INFORME_FIRMAR'],
    }]);

    expect(componente.informacionRol('DIRECCION_TECNICA')?.puede).toContain('Autorizar informes finales');
  });
});
