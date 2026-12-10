import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, timeout } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-mi-perfil', standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './mi-perfil.component.html', styleUrl: './mi-perfil.component.css',
})
export class MiPerfilComponent {
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  guardando = false;
  cambiarContrasena = false;
  error = '';
  aviso = '';
  readonly formulario = this.fb.nonNullable.group({
    nombre: [this.auth.getCurrentUser()?.nombre ?? '', [Validators.required, Validators.maxLength(200)]],
    email: [this.auth.getCurrentUser()?.email ?? '', [Validators.required, Validators.email, Validators.maxLength(256)]],
    claveActual: ['', Validators.required],
    nuevaClave: [''],
    confirmar: [''],
  });

  guardar(): void {
    if (this.guardando) return;
    this.error = ''; this.aviso = '';
    const valor = this.formulario.getRawValue();
    if (this.formulario.invalid || !valor.nombre.trim()
      || this.cambiarContrasena && (valor.nuevaClave.length < 12 || valor.nuevaClave !== valor.confirmar)) {
      this.formulario.markAllAsTouched();
      this.error = 'Revisa nombre, correo y contraseña actual. Si cambias la contraseña, usa al menos 12 caracteres y confírmala.';
      return;
    }
    this.guardando = true;
    this.auth.actualizarPerfil({
      nombre: valor.nombre.trim(), email: valor.email.trim(), claveActual: valor.claveActual,
      ...(this.cambiarContrasena ? { nuevaClave: valor.nuevaClave } : {}),
    }).pipe(timeout(30000), takeUntilDestroyed(this.destroyRef), finalize(() => {
      this.guardando = false; this.cdr.markForCheck();
    })).subscribe({
      next: r => {
        this.formulario.patchValue({ claveActual: '', nuevaClave: '', confirmar: '' });
        this.cambiarContrasena = false;
        if (r.requiereReingreso) this.auth.solicitarReingreso();
        else {
          this.formulario.patchValue({ nombre: r.usuario.nombre, email: r.usuario.email });
          this.aviso = 'Nombre actualizado. Tu cuenta, tus procesos y los datos históricos se conservaron.';
        }
      },
      error: r => {
        this.formulario.patchValue({ claveActual: '', nuevaClave: '', confirmar: '' });
        this.error = r?.error?.errors ? Object.values(r.error.errors).flat().join(' ')
          : r?.error?.title ?? 'No se pudo actualizar tu perfil. Verifica tu sesión y vuelve a intentarlo.';
      },
    });
  }
}
