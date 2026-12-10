import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);
  enviando = false;
  error = '';
  get avisoReingreso(): boolean { return this.route.snapshot.queryParamMap.get('motivo') === 'datos-actualizados'; }
  readonly formulario = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    clave: ['', [Validators.required]],
  });

  ingresar(): void {
    if (this.formulario.invalid || this.enviando) { this.formulario.markAllAsTouched(); return; }
    this.enviando = true; this.error = '';
    this.auth.login(this.formulario.getRawValue()).pipe(finalize(() => { this.enviando = false; this.cdr.markForCheck(); })).subscribe({
      next: () => {
        const retorno = this.route.snapshot.queryParamMap.get('returnUrl');
        const destino = retorno?.startsWith('/portal/') ? retorno : this.auth.rutaInicial();
        void this.router.navigateByUrl(destino);
      },
      error: () => { this.error = 'No fue posible iniciar sesión. Verifica tus credenciales.'; this.cdr.markForCheck(); },
    });
  }
}
