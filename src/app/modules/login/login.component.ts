import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  enviando = false;
  error = '';
  readonly formulario = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    clave: ['', [Validators.required]],
  });

  ingresar(): void {
    if (this.formulario.invalid || this.enviando) { this.formulario.markAllAsTouched(); return; }
    this.enviando = true; this.error = '';
    this.auth.login(this.formulario.getRawValue()).pipe(finalize(() => { this.enviando = false; this.cdr.markForCheck(); })).subscribe({
      next: (usuario) => void this.router.navigate([usuario.requiereCambioClave ? '/cambiar-clave' : '/dashboard']),
      error: () => { this.error = 'No fue posible iniciar sesión. Verifica tus credenciales.'; this.cdr.markForCheck(); },
    });
  }
}
