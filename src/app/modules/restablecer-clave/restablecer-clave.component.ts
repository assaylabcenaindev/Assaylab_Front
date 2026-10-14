import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-restablecer-clave',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './restablecer-clave.component.html',
  styleUrl: '../recuperar-clave/recuperar-clave.component.css',
})
export class RestablecerClaveComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';
  guardando = false;
  completado = false;
  error = this.token ? '' : 'El enlace de recuperación no contiene un token válido.';
  readonly formulario = this.fb.nonNullable.group({
    nuevaClave: ['', [Validators.required, Validators.minLength(12)]],
    confirmar: ['', Validators.required],
  });

  guardar(): void {
    const valor = this.formulario.getRawValue();
    if (!this.token || this.formulario.invalid || valor.nuevaClave !== valor.confirmar || this.guardando) {
      this.error = 'Revisa el enlace y confirma una contraseña de al menos 12 caracteres.';
      this.formulario.markAllAsTouched();
      return;
    }
    this.guardando = true;
    this.error = '';
    this.auth.restablecerClave(this.token, valor.nuevaClave)
      .pipe(finalize(() => { this.guardando = false; this.cdr.markForCheck(); }))
      .subscribe({
        next: () => { this.completado = true; this.cdr.markForCheck(); },
        error: () => { this.error = 'El enlace expiró, ya fue utilizado o la contraseña no cumple la política.'; this.cdr.markForCheck(); },
      });
  }
}
