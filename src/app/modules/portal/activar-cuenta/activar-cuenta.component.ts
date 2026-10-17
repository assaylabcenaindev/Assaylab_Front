import { CommonModule, Location } from '@angular/common';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { PortalService } from '../../../core/services/portal.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-activar-cuenta', standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './activar-cuenta.component.html', styleUrl: './activar-cuenta.component.css',
})
export class ActivarCuentaComponent {
  private readonly fb = inject(FormBuilder);
  private readonly portal = inject(PortalService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';
  guardando = false; completado = false;
  error = this.token ? '' : 'El enlace no es válido, expiró o ya fue utilizado.';
  readonly formulario = this.fb.nonNullable.group({
    nuevaClave: ['', [Validators.required, Validators.minLength(12)]],
    confirmar: ['', Validators.required],
  });

  constructor() {
    this.auth.logout(false);
    inject(Location).replaceState('/activar-cuenta');
  }

  activar(): void {
    const valor = this.formulario.getRawValue();
    if (!this.token || this.formulario.invalid || valor.nuevaClave !== valor.confirmar || this.guardando) {
      this.error = 'Revisa el enlace y confirma una contraseña de al menos 12 caracteres.';
      this.formulario.markAllAsTouched(); return;
    }
    this.guardando = true; this.error = '';
    this.portal.activarCuenta(this.token, valor.nuevaClave)
      .pipe(finalize(() => { this.guardando = false; this.cdr.markForCheck(); }))
      .subscribe({
        next: () => { this.completado = true; this.formulario.reset(); this.cdr.markForCheck(); },
        error: (error) => {
          this.error = error.status === 422
            ? 'La contraseña no cumple la política de seguridad.'
            : 'El enlace no es válido, expiró o ya fue utilizado.';
          this.cdr.markForCheck();
        },
      });
  }
  irAlAcceso(): void { void this.router.navigate(['/login'], { replaceUrl: true }); }
}
