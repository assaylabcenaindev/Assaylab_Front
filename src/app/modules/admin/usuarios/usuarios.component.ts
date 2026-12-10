import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, finalize, Subject, Subscription, timeout } from 'rxjs';
import { FeedbackService } from '../../../core/services/feedback.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  CrearUsuarioRequest,
  EditarUsuarioRequest,
  RolPermisos,
  UsuarioAdministrable,
  ModuloPermisos,
  PermisoSeleccionable,
} from '../../../core/models/auth.model';
import { ConfirmacionDobleComponent } from '../../../shared/components/confirmacion-doble/confirmacion-doble.component';

@Component({ selector: 'app-usuarios', standalone: true, imports: [CommonModule, ReactiveFormsModule, ConfirmacionDobleComponent], templateUrl: './usuarios.component.html', styleUrls: ['./usuarios.component.css', './usuarios.feedback.css'] })
export class UsuariosComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly feedback = inject(FeedbackService);
  private readonly auth = inject(AuthService);

  private readonly destroyRef = inject(DestroyRef);
  private readonly cambiosFiltro = new Subject<void>();
  private lectura?: Subscription;
  total = 0;

  get administracionCompleta(): boolean { return this.auth.tienePermiso('USUARIOS_GESTIONAR'); }
  get roles(): string[] {
    return this.administracionCompleta
      ? this.guiaRoles.filter(rol => rol.permisos.every(p => this.auth.tienePermiso(p))).map(rol => rol.codigo)
      : ['ANALISTA', 'CLIENTE'];
  }
  puedeEditar(usuario: UsuarioAdministrable): boolean {
    return this.administracionCompleta
      ? usuario.roles.every(rol => this.informacionRol(rol)?.permisos.every(p => this.auth.tienePermiso(p)) === true)
      : usuario.roles.length > 0 && usuario.roles.every(rol => this.roles.includes(rol));
  }
  guiaRoles: RolPermisos[] = [];
  usuarios: UsuarioAdministrable[] = [];
  cargando = true;
  error = '';
  aviso = '';
  guardando = false;
  seleccionado: UsuarioAdministrable | null = null;
  usuarioRetiro: UsuarioAdministrable | null = null;
  usuarioEliminacion: UsuarioAdministrable | null = null;
  pestana: 'crear' | 'administrar' | 'guia' | 'roles' = 'administrar';
  modulosPermisos: ModuloPermisos[] = [];
  cargandoPermisos = false;
  errorPermisos = '';
  guardandoRol = false;
  filtroPermisos = '';
  private volverAFormularioUsuario = false;
  readonly formularioRol = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    proposito: ['', Validators.maxLength(400)],
    permisos: [[] as string[], Validators.required],
  });
  busqueda = '';
  rolFiltro = '';
  pagina = 1;
  readonly porPagina = 20;
  readonly formulario = this.fb.nonNullable.group({
    nombre: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    roles: [[] as string[]],
    claveInicial: [
      '',
      [
        Validators.required,
        Validators.minLength(12),
        Validators.pattern(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s])/),
      ],
    ],
    activo: [true],
  });

  ngOnInit(): void {
    this.cargar();
    this.cargarGuiaRoles();
    this.cambiosFiltro.pipe(debounceTime(250), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.cargar(1));
  }

  cargarGuiaRoles(): void {
    this.http.get<RolPermisos[]>('/api/v1/usuarios/roles').subscribe({
      next: (roles) => { this.guiaRoles = roles; this.cdr.markForCheck(); },
      error: () => {
        this.error = 'Los usuarios se cargaron, pero no fue posible consultar la guía de roles.';
        this.cdr.markForCheck();
      },
    });
  }

  cargar(pagina = this.pagina): void {
    this.lectura?.unsubscribe();
    this.cargando = true;
    this.error = '';
    this.lectura = this.http.get<{ items: UsuarioAdministrable[]; total: number }>('/api/v1/usuarios/pagina', {
      params: { pagina, filtro: this.busqueda, rol: this.rolFiltro },
    }).pipe(timeout(15000), takeUntilDestroyed(this.destroyRef), finalize(() => {
      this.cargando = false;
      this.cdr.markForCheck();
    })).subscribe({
      next: respuesta => {
        this.usuarios = respuesta.items;
        this.total = respuesta.total;
        this.pagina = pagina;
        if (pagina > this.totalPaginas) queueMicrotask(() => {
          if (!this.destroyRef.destroyed && this.pagina === pagina) this.cargar(this.totalPaginas);
        });
      },
      error: () => { this.error = 'No se pudo cargar usuarios.'; },
    });
  }

  editar(usuario: UsuarioAdministrable): void {
    this.seleccionado = usuario;
    this.formulario.setValue({
      nombre: usuario.nombre,
      email: usuario.email,
      roles: [...usuario.roles],
      claveInicial: '',
      activo: usuario.activo,
    });
    this.formulario.controls.claveInicial.disable();
    this.pestana = 'crear';
    this.aviso = '';
    queueMicrotask(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  nuevo(): void {
    this.seleccionado = null;
    this.formulario.controls.claveInicial.enable();
    this.formulario.reset({ nombre: '', email: '', roles: [], claveInicial: '', activo: true });
    this.pestana = 'crear';
    this.aviso = '';
  }

  administrar(): void { this.pestana = 'administrar'; this.seleccionado = null; this.cargar(1); }
  verGuiaRoles(): void { this.pestana = 'guia'; this.seleccionado = null; }

  crearRol(): void {
    if (!this.administracionCompleta) return;
    if (this.pestana !== 'roles') this.volverAFormularioUsuario = this.pestana === 'crear';
    this.pestana = 'roles';
    this.error = '';
    this.aviso = '';
    if (this.modulosPermisos.length || this.cargandoPermisos) return;
    this.cargarPermisos();
  }

  cargarPermisos(): void {
    if (!this.administracionCompleta || this.cargandoPermisos) return;
    this.cargandoPermisos = true;
    this.errorPermisos = '';
    this.http.get<ModuloPermisos[]>('/api/v1/usuarios/permisos')
      .pipe(timeout(15000), takeUntilDestroyed(this.destroyRef), finalize(() => {
        this.cargandoPermisos = false;
        this.cdr.markForCheck();
      })).subscribe({
        next: modulos => { this.modulosPermisos = modulos; },
        error: () => { this.errorPermisos = 'No pudimos consultar el catálogo de permisos. No se puede crear un rol sin validarlo.'; },
      });
  }

  coincidePermiso(permiso: PermisoSeleccionable, modulo = ''): boolean {
    const texto = this.filtroPermisos.trim().toLocaleLowerCase();
    return this.formularioRol.controls.permisos.value.includes(permiso.codigo) || !texto
      || `${modulo} ${permiso.nombre} ${permiso.descripcion} ${permiso.codigo}`.toLocaleLowerCase().includes(texto);
  }
  coincideModulo(modulo: ModuloPermisos): boolean { return modulo.permisos.some(p => this.coincidePermiso(p, modulo.nombre)); }
  moduloCompleto(modulo: ModuloPermisos): boolean {
    const asignables = modulo.permisos.filter(p => p.asignable);
    return asignables.length > 0 && asignables.every(p => this.formularioRol.controls.permisos.value.includes(p.codigo));
  }
  moduloParcial(modulo: ModuloPermisos): boolean {
    return !this.moduloCompleto(modulo) && modulo.permisos.some(p => this.formularioRol.controls.permisos.value.includes(p.codigo));
  }
  moduloAsignable(modulo: ModuloPermisos): boolean { return modulo.permisos.some(p => p.asignable); }
  nombresRequisitos(permiso: PermisoSeleccionable): string {
    return this.modulosPermisos.flatMap(m => m.permisos).filter(p => permiso.requiere.includes(p.codigo)).map(p => p.nombre).join(', ');
  }

  alternarPermiso(codigo: string, marcado: boolean): void {
    if (!this.administracionCompleta || this.guardandoRol) return;
    const catalogo = new Map(this.modulosPermisos.flatMap(m => m.permisos).map(p => [p.codigo, p]));
    const opcion = catalogo.get(codigo);
    if (!opcion?.asignable) return;
    const elegidos = new Set(this.formularioRol.controls.permisos.value);
    if (marcado) {
      const agregar = (clave: string): void => {
        const permiso = catalogo.get(clave);
        if (!permiso?.asignable || elegidos.has(clave)) return;
        elegidos.add(clave);
        permiso.requiere.forEach(agregar);
      };
      agregar(codigo);
    } else {
      elegidos.delete(codigo);
      let anterior: number;
      do {
        anterior = elegidos.size;
        for (const clave of elegidos) {
          if (catalogo.get(clave)?.requiere.some(requerido => !elegidos.has(requerido))) elegidos.delete(clave);
        }
      } while (anterior !== elegidos.size);
    }
    this.formularioRol.controls.permisos.setValue([...elegidos].sort());
    this.formularioRol.controls.permisos.markAsTouched();
  }

  alternarModulo(modulo: ModuloPermisos, marcado: boolean): void {
    modulo.permisos.filter(p => p.asignable).forEach(p => this.alternarPermiso(p.codigo, marcado));
  }

  guardarRol(): void {
    if (!this.administracionCompleta || this.guardandoRol || !this.modulosPermisos.length) return;
    this.error = '';
    this.aviso = '';
    if (this.formularioRol.invalid || this.formularioRol.controls.nombre.value.trim().length < 3) {
      this.formularioRol.markAllAsTouched();
      this.error = 'Escribe un nombre de 3 a 80 caracteres y selecciona al menos un permiso.';
      return;
    }
    const valor = this.formularioRol.getRawValue();
    this.guardandoRol = true;
    this.http.post<RolPermisos>('/api/v1/usuarios/roles', {
      nombre: valor.nombre.trim(), proposito: valor.proposito.trim(), permisos: [...valor.permisos],
    }).pipe(timeout(20000), takeUntilDestroyed(this.destroyRef), finalize(() => {
      this.guardandoRol = false;
      this.cdr.markForCheck();
    })).subscribe({
      next: rol => {
        this.guiaRoles = [...this.guiaRoles.filter(x => x.codigo !== rol.codigo), rol];
        this.formularioRol.reset({ nombre: '', proposito: '', permisos: [] });
        this.filtroPermisos = '';
        this.aviso = `Rol «${rol.nombre}» creado. Ya puedes seleccionarlo al crear o editar un usuario.`;
        this.pestana = this.volverAFormularioUsuario ? 'crear' : 'guia';
        this.feedback.success(this.aviso, 'Rol creado');
      },
      error: respuesta => {
        const errores = respuesta?.error?.errors as Record<string, string[]> | undefined;
        this.error = errores ? Object.values(errores).flat().join(' ') : respuesta?.error?.detail ?? respuesta?.error?.title ??
          'No se pudo crear el rol. Los permisos seleccionados se conservaron para revisar el problema.';
        this.feedback.error(this.error, 'Creación de rol');
      },
    });
  }

  actualizarBusqueda(valor: string): void { this.busqueda = valor; this.cambiosFiltro.next(); }
  actualizarRol(valor: string): void { this.rolFiltro = valor; this.cambiosFiltro.next(); }
  get usuariosPagina(): UsuarioAdministrable[] { return this.usuarios; }
  get totalPaginas(): number { return Math.max(1, Math.ceil(this.total / this.porPagina)); }
  cambiarPagina(delta: number): void { this.cargar(Math.min(this.totalPaginas, Math.max(1, this.pagina + delta))); }
  etiquetaRol(rol: string): string { return rol.replaceAll('_', ' '); }
  informacionRol(rol: string): RolPermisos | undefined { return this.guiaRoles.find((item) => item.codigo === rol); }

  alternarRol(rol: string, marcado: boolean): void {
    const actuales = this.formulario.controls.roles.value;
    this.formulario.controls.roles.setValue(
      marcado ? [...actuales, rol] : actuales.filter((actual) => actual !== rol),
    );
    this.formulario.controls.roles.markAsTouched();
    this.formulario.controls.roles.updateValueAndValidity();
  }

  guardar(): void {
    this.error = '';
    this.aviso = '';
    if (this.formulario.invalid || this.formulario.controls.roles.value.length === 0) {
      this.formulario.markAllAsTouched();
      this.error = this.mensajeValidacion();
      this.feedback.error(this.error, 'No se puede crear la cuenta');
      this.cdr.markForCheck();
      return;
    }
    if (this.guardando) return;
    this.guardando = true;

    const valor = this.formulario.getRawValue();
    const solicitud = this.seleccionado
      ? this.http.put(`/api/v1/usuarios/${this.seleccionado.id}`, {
          nombre: valor.nombre,
          email: valor.email,
          roles: valor.roles,
          activo: valor.activo,
        } satisfies EditarUsuarioRequest)
      : this.http.post('/api/v1/usuarios', {
          nombre: valor.nombre,
          email: valor.email,
          roles: valor.roles,
          claveInicial: valor.claveInicial,
        } satisfies CrearUsuarioRequest);

    solicitud.subscribe({
      next: () => {
        this.guardando = false;
        if (this.seleccionado && this.seleccionado.id === this.auth.getCurrentUser()?.id
          && this.seleccionado?.email.toLowerCase() !== valor.email.trim().toLowerCase()) {
          this.formulario.reset();
          this.auth.solicitarReingreso();
          return;
        }
        this.aviso = this.seleccionado
          ? 'Usuario actualizado. Los cambios aplican desde ahora; el historial se conserva.'
          : 'Usuario creado. Se enviaron instrucciones seguras al correo registrado.';
        this.feedback.success(this.aviso, this.seleccionado ? 'Usuario actualizado' : 'Usuario creado');
        this.seleccionado = null;
        this.formulario.controls.claveInicial.enable();
        this.formulario.reset({ nombre: '', email: '', roles: [], claveInicial: '', activo: true });
        this.pestana = 'administrar';
        this.cargar();
      },
      error: (respuesta) => {
        this.guardando = false;
        this.error = this.mensajeErrorServidor(respuesta);
        this.feedback.error(this.error, 'No se pudo guardar el usuario');
        this.cdr.markForCheck();
      },
    });
  }

  private mensajeValidacion(): string {
    if (this.formulario.controls.nombre.invalid) return 'Escribe el nombre completo de la persona.';
    if (this.formulario.controls.email.invalid) return 'Escribe un correo electrónico válido.';
    if (!this.seleccionado && this.formulario.controls.claveInicial.invalid) {
      return 'La clave temporal debe tener al menos 12 caracteres, mayúscula, minúscula, número y símbolo.';
    }
    if (this.formulario.controls.roles.value.length === 0) return 'Selecciona al menos un rol.';
    return 'Revisa los datos marcados antes de continuar.';
  }

  private mensajeErrorServidor(respuesta: any): string {
    if (respuesta?.status === 0) return 'No hay conexión con la API. Verifica que el backend esté encendido.';
    if (respuesta?.status === 409) return 'Ese correo ya está registrado. Búscalo en la lista de usuarios.';
    if (respuesta?.error?.errors) return Object.values(respuesta.error.errors).flat().join(' ');
    return respuesta?.error?.mensaje ?? respuesta?.error?.detail ?? respuesta?.error?.title ??
      'El servidor rechazó la operación. Revisa los datos e inténtalo nuevamente.';
  }

  solicitarRetiro(usuario: UsuarioAdministrable): void { this.usuarioRetiro = usuario; this.error = ''; }
  cancelarRetiro(): void { if (!this.guardando) this.usuarioRetiro = null; }
  confirmarRetiro(): void {
    if (!this.usuarioRetiro || this.guardando) return;
    const id = this.usuarioRetiro.id;
    this.guardando = true;
    this.http.post(`/api/v1/usuarios/${id}/deshabilitar`, {}).subscribe({
      next: () => {
        this.guardando = false;
        this.usuarioRetiro = null;
        this.aviso = 'Acceso eliminado. Las solicitudes, cotizaciones, órdenes, resultados e informes históricos se conservaron.';
        this.cargar();
      },
      error: () => {
        this.guardando = false;
        this.error = 'No se pudo eliminar el acceso del usuario.';
        this.cdr.markForCheck();
      },
    });
  }

  solicitarEliminacion(usuario: UsuarioAdministrable): void {
    this.usuarioEliminacion = usuario;
    this.error = '';
  }

  cancelarEliminacion(): void {
    if (!this.guardando) this.usuarioEliminacion = null;
  }

  confirmarEliminacion(): void {
    if (!this.usuarioEliminacion || this.guardando) return;
    const id = this.usuarioEliminacion.id;
    this.guardando = true;
    this.http.delete(`/api/v1/usuarios/${id}`).subscribe({
      next: () => {
        this.guardando = false;
        this.usuarioEliminacion = null;
        this.aviso = 'Usuario eliminado definitivamente. Su cuenta y sus credenciales ya no existen.';
        this.feedback.success(this.aviso, 'Usuario eliminado');
        this.cargar();
      },
      error: (respuesta) => {
        this.guardando = false;
        this.usuarioEliminacion = null;
        this.error = respuesta?.error?.detail ?? respuesta?.error?.title ??
          'No se pudo eliminar el usuario. Si tiene historial, utiliza Eliminar acceso.';
        this.feedback.error(this.error, 'No se pudo eliminar el usuario');
        this.cdr.markForCheck();
      },
    });
  }
}
