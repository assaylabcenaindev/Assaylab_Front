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
} from '../../../core/models/auth.model';
import { ConfirmacionDobleComponent } from '../../../shared/components/confirmacion-doble/confirmacion-doble.component';

const ROLES = ['ADMIN', 'SECRETARIA', 'ANALISTA', 'DIRECCION_TECNICA', 'AUDITOR', 'CLIENTE'];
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
  get roles(): string[] { return this.administracionCompleta ? ROLES : ['ANALISTA', 'CLIENTE']; }
  puedeEditar(usuario: UsuarioAdministrable): boolean {
    return this.administracionCompleta || (usuario.roles.length > 0 && usuario.roles.every(rol => this.roles.includes(rol)));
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
  pestana: 'crear' | 'administrar' | 'guia' = 'administrar';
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
