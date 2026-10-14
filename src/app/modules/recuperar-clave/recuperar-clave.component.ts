import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-recuperar-clave',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './recuperar-clave.component.html',
  styleUrl: './recuperar-clave.component.css',
})
export class RecuperarClaveComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);
  enviando = false;
  mensaje = '';
  error = '';
  readonly formulario = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  enviar(): void {
    if (this.formulario.invalid || this.enviando) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando = true;
    this.error = '';
    this.auth.solicitarRecuperacion(this.formulario.getRawValue().email)
      .pipe(finalize(() => { this.enviando = false; this.cdr.markForCheck(); }))
      .subscribe({
        next: (respuesta) => { this.mensaje = respuesta.mensaje; this.cdr.markForCheck(); },
        error: () => { this.error = 'No fue posible procesar la solicitud. Intenta nuevamente.'; this.cdr.markForCheck(); },
      });
  }
}
