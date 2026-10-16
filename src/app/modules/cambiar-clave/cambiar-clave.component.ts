import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

@Component({ selector: 'app-cambiar-clave', standalone: true, imports: [CommonModule, ReactiveFormsModule], templateUrl: './cambiar-clave.component.html', styleUrl: './cambiar-clave.component.css' })
export class CambiarClaveComponent {
  private readonly fb = inject(FormBuilder); private readonly auth = inject(AuthService); private readonly router = inject(Router); private readonly cdr = inject(ChangeDetectorRef);
  guardando = false; mensaje = ''; error = '';
  readonly formulario = this.fb.nonNullable.group({ claveActual: ['', Validators.required], nuevaClave: ['', [Validators.required, Validators.minLength(12)]], confirmar: ['', Validators.required] });
  guardar(): void {
    if (this.formulario.invalid || this.formulario.value.nuevaClave !== this.formulario.value.confirmar) { this.error = 'Revisa los campos y confirma la nueva contraseña.'; this.formulario.markAllAsTouched(); return; }
    const { claveActual, nuevaClave } = this.formulario.getRawValue(); this.guardando = true; this.error = '';
    this.auth.cambiarClave({ claveActual, nuevaClave }).pipe(finalize(() => { this.guardando = false; this.cdr.markForCheck(); })).subscribe({
      next: () => { this.mensaje = 'Contraseña actualizada.'; void this.router.navigate([this.auth.rutaInicial()]); }, error: () => { this.error = 'No se pudo actualizar la contraseña.'; this.cdr.markForCheck(); } });
  }
}
