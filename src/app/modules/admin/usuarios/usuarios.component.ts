import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import {
  CrearUsuarioRequest,
  EditarUsuarioRequest,
  UsuarioAdministrable,
} from '../../../core/models/auth.model';

const ROLES = ['ADMIN', 'SECRETARIA', 'ANALISTA', 'DIRECCION_TECNICA', 'AUDITOR', 'CLIENTE'];
@Component({ selector: 'app-usuarios', standalone: true, imports: [CommonModule, ReactiveFormsModule], templateUrl: './usuarios.component.html', styleUrl: './usuarios.component.css' })
export class UsuariosComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly roles = ROLES;
  usuarios: UsuarioAdministrable[] = [];
  cargando = true;
  error = '';
  seleccionado: UsuarioAdministrable | null = null;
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
  }

  cargar(): void {
    this.cargando = true;
    this.http.get<UsuarioAdministrable[]>('/api/v1/usuarios').subscribe({
      next: (usuarios) => {
        this.usuarios = usuarios;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.error = 'No se pudo cargar usuarios.';
        this.cargando = false;
        this.cdr.markForCheck();
      },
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
  }

  nuevo(): void {
    this.seleccionado = null;
    this.formulario.controls.claveInicial.enable();
    this.formulario.reset({ nombre: '', email: '', roles: [], claveInicial: '', activo: true });
  }

  alternarRol(rol: string, marcado: boolean): void {
    const actuales = this.formulario.controls.roles.value;
    this.formulario.controls.roles.setValue(
      marcado ? [...actuales, rol] : actuales.filter((actual) => actual !== rol),
    );
  }

  guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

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
        this.nuevo();
        this.cargar();
      },
      error: () => { this.error = 'No se pudo guardar el usuario.'; this.cdr.markForCheck(); },
    });
  }

  deshabilitar(usuario: UsuarioAdministrable): void {
    this.http.post(`/api/v1/usuarios/${usuario.id}/deshabilitar`, {}).subscribe({
      next: () => this.cargar(),
      error: () => { this.error = 'No se pudo deshabilitar el usuario.'; this.cdr.markForCheck(); },
    });
  }
}
