import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UsuariosComponent } from './usuarios.component';
import { AuthService } from '../../../core/services/auth.service';

describe('UsuariosComponent', () => {
  let componente: UsuariosComponent;
  let http: HttpTestingController;
  let fixture: ComponentFixture<UsuariosComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UsuariosComponent],
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { tienePermiso: () => true, getCurrentUser: () => null, solicitarReingreso: jasmine.createSpy('solicitarReingreso') } }],
    });
    fixture = TestBed.createComponent(UsuariosComponent);
    componente = fixture.componentInstance;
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
      email: 'cuenta@assaylab.local',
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
  it('permite cambiar el correo sin crear otra cuenta y conserva el formulario ante duplicados', () => {
    const cuenta = { id: 'u-2', nombre: 'Persona', email: 'anterior@example.test', roles: ['CLIENTE'], activo: true, requiereCambioClave: false };
    componente.editar(cuenta);
    componente.formulario.controls.email.setValue('nuevo@example.test');
    componente.guardar();
    const r = http.expectOne('/api/v1/usuarios/u-2');
    expect(r.request.body.email).toBe('nuevo@example.test');
    expect(r.request.method).toBe('PUT');
    r.flush({ errors: { email: ['Ese correo ya está registrado.'] } }, { status: 400, statusText: 'Bad Request' });
    expect(componente.error).toContain('Ese correo ya está registrado');
    expect(componente.formulario.controls.email.value).toBe('nuevo@example.test');
    expect(componente.seleccionado?.id).toBe('u-2');
    http.expectNone('/api/v1/usuarios');
  });

  it('solicita reingreso si la administración cambia el correo de su propia cuenta', () => {
    const cuenta = { id: 'u-1', nombre: 'Persona', email: 'anterior@example.test', roles: ['ADMIN'], activo: true, requiereCambioClave: false };
    spyOn(TestBed.inject(AuthService), 'getCurrentUser').and.returnValue({ ...cuenta, permisos: [] });
    componente.editar(cuenta);
    componente.formulario.controls.email.setValue('nuevo@example.test');
    componente.guardar();
    http.expectOne('/api/v1/usuarios/u-1').flush(null);
    expect(TestBed.inject(AuthService).solicitarReingreso).toHaveBeenCalled();
    http.expectNone(req => req.url === '/api/v1/usuarios/pagina');
  });

  const modulos = () => [{
    codigo: 'informes', nombre: 'Informes', permisos: [
      { codigo: 'INFORME_REVISAR', nombre: 'Revisar', descripcion: 'Revisión documental', requiere: [], sensible: false, asignable: true },
      { codigo: 'INFORME_AUTORIZAR', nombre: 'Autorizar', descripcion: 'Autorización técnica', requiere: ['INFORME_REVISAR'], sensible: true, asignable: true },
      { codigo: 'USUARIOS_GESTIONAR', nombre: 'Administrar', descripcion: 'Permiso no delegable por esta cuenta', requiere: [], sensible: true, asignable: false },
    ],
  }];

  it('carga los permisos por módulo y añade los requisitos al marcar una función', () => {
    componente.crearRol();
    expect(componente.pestana).toBe('roles');
    http.expectOne('/api/v1/usuarios/permisos').flush(modulos());
    componente.alternarPermiso('INFORME_AUTORIZAR', true);
    expect(componente.formularioRol.controls.permisos.value).toEqual(['INFORME_AUTORIZAR', 'INFORME_REVISAR']);
    componente.alternarPermiso('INFORME_REVISAR', false);
    expect(componente.formularioRol.controls.permisos.value).toEqual([]);
  });

  it('no permite seleccionar un permiso no delegable', () => {
    componente.modulosPermisos = modulos();
    componente.alternarPermiso('USUARIOS_GESTIONAR', true);
    expect(componente.formularioRol.controls.permisos.value).toEqual([]);
  });

  it('crea un rol y lo ofrece inmediatamente al asignar responsabilidades a usuarios', () => {
    componente.modulosPermisos = modulos();
    componente.formularioRol.setValue({ nombre: 'Revisor de calidad', proposito: 'Verificar documentos', permisos: ['INFORME_REVISAR'] });
    componente.guardarRol();
    const alta = http.expectOne('/api/v1/usuarios/roles');
    expect(alta.request.method).toBe('POST');
    expect(alta.request.body).toEqual({ nombre: 'Revisor de calidad', proposito: 'Verificar documentos', permisos: ['INFORME_REVISAR'] });
    alta.flush({ codigo: 'ROL_REVISOR_DE_CALIDAD', nombre: 'Revisor de calidad', proposito: 'Verificar documentos',
      puede: ['Revisar informes'], noPuede: [], permisos: ['INFORME_REVISAR'], personalizado: true });
    expect(componente.roles).toContain('ROL_REVISOR_DE_CALIDAD');
    expect(componente.informacionRol('ROL_REVISOR_DE_CALIDAD')?.personalizado).toBeTrue();
    expect(componente.aviso).toContain('Ya puedes seleccionarlo');
    http.expectNone(req => req.url.startsWith('/api/v1/usuarios/') && req.method === 'PUT');
  });

  it('conserva el formulario de rol cuando el servidor rechaza un nombre duplicado', () => {
    componente.modulosPermisos = modulos();
    componente.formularioRol.setValue({ nombre: 'Revisor', proposito: '', permisos: ['INFORME_REVISAR'] });
    componente.guardarRol();
    http.expectOne('/api/v1/usuarios/roles').flush({ title: 'Ya existe un rol con ese nombre.' }, { status: 409, statusText: 'Conflict' });
    expect(componente.formularioRol.controls.nombre.value).toBe('Revisor');
    expect(componente.formularioRol.controls.permisos.value).toEqual(['INFORME_REVISAR']);
    expect(componente.error).toContain('Ya existe');
  });

  it('bloquea la creación sin nombre o permisos antes de llamar al servidor', () => {
    componente.modulosPermisos = modulos();
    componente.guardarRol();
    http.expectNone('/api/v1/usuarios/roles');
    expect(componente.error).toContain('selecciona al menos un permiso');
  });

  it('conserva los datos del usuario al crear un rol desde su formulario y no lo asigna sin guardar', () => {
    componente.nuevo();
    componente.formulario.controls.nombre.setValue('Cuenta en preparación');
    componente.modulosPermisos = modulos();
    componente.crearRol();
    componente.formularioRol.setValue({ nombre: 'Revisor adicional', proposito: '', permisos: ['INFORME_REVISAR'] });
    componente.guardarRol();
    http.expectOne('/api/v1/usuarios/roles').flush({ codigo: 'ROL_REVISOR_ADICIONAL', nombre: 'Revisor adicional',
      proposito: '', puede: [], noPuede: [], permisos: ['INFORME_REVISAR'], personalizado: true });
    expect(componente.pestana).toBe('crear');
    expect(componente.formulario.controls.nombre.value).toBe('Cuenta en preparación');
    expect(componente.formulario.controls.roles.value).toEqual([]);
    http.expectNone(req => req.url === '/api/v1/usuarios');
  });

  it('las casillas visibles seleccionan requisitos y mantienen bloqueados los permisos no delegables', () => {
    componente.modulosPermisos = modulos();
    componente.pestana = 'roles';
    fixture.detectChanges();
    http.expectOne(req => req.url === '/api/v1/usuarios/pagina').flush({ items: [], total: 0 });
    http.expectOne('/api/v1/usuarios/roles').flush([]);
    const opciones = Array.from(fixture.nativeElement.querySelectorAll('.permission-option')) as HTMLElement[];
    const autorizar = opciones.find(x => x.textContent?.includes('Autorización técnica'))!.querySelector('input') as HTMLInputElement;
    const administrar = opciones.find(x => x.textContent?.includes('Permiso no delegable'))!.querySelector('input') as HTMLInputElement;
    expect(administrar.disabled).toBeTrue();
    autorizar.click();
    fixture.detectChanges();
    expect(componente.formularioRol.controls.permisos.value).toEqual(['INFORME_AUTORIZAR', 'INFORME_REVISAR']);
    expect(opciones[0].querySelector('input')!.checked).toBeTrue();
  });

  it('no muestra la pestaña de creación a una cuenta sin gestión completa de usuarios', () => {
    spyOn(TestBed.inject(AuthService), 'tienePermiso').and.returnValue(false);
    fixture.detectChanges();
    http.expectOne(req => req.url === '/api/v1/usuarios/pagina').flush({ items: [], total: 0 });
    http.expectOne('/api/v1/usuarios/roles').flush([]);
    expect(fixture.nativeElement.querySelector('.roles-create')).toBeNull();
    expect(fixture.nativeElement.querySelector('.tabs').textContent).not.toContain('Crear rol');
    componente.crearRol();
    http.expectNone('/api/v1/usuarios/permisos');
  });
});
