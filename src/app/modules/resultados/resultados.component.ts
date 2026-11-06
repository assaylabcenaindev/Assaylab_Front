import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormularioResultado, PresentacionResultado } from '../../core/models/resultado.model';
import { ResultadosService } from '../../core/services/resultados.service';

@Component({
  selector: 'app-resultados',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './resultados.component.html',
  styleUrl: './resultados.component.css',
})
export class ResultadosComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ResultadosService);
  private readonly cdr = inject(ChangeDetectorRef);

  ordenId = '';
  otAnalisisId = '';
  formulario?: FormularioResultado;
  valores: Record<string, string> = {};
  presentacion: PresentacionResultado = { origen: 'Manual' };
  etag = '';
  cargando = true;
  guardando = false;
  completando = false;
  corrigiendo = false;
  modoCorreccion = false;
  motivoCorreccion = '';
  conflicto = false;
  error = '';
  aviso = '';

  ngOnInit(): void {
    this.ordenId = this.route.snapshot.paramMap.get('ordenId') ?? '';
    this.otAnalisisId = this.route.snapshot.paramMap.get('otAnalisisId') ?? '';
    this.cargar();
  }

  get faltanRequeridos(): boolean {
    return !!this.formulario?.campos.some(
      (campo) => campo.requerido && !this.valores[campo.clave]?.trim(),
    );
  }

  get resultadoCompletado(): boolean {
    return this.formulario?.estado.trim().toLocaleLowerCase() === 'completado';
  }

  cargar(): void {
    if (!this.ordenId || !this.otAnalisisId) {
      this.cargando = false;
      this.error = 'La orden o el análisis no son válidos.';
      return;
    }
    this.cargando = true;
    this.error = '';
    this.api.obtener(this.ordenId, this.otAnalisisId).subscribe({
      next: ({ formulario, etag }) => this.actualizar(formulario, etag),
      error: (respuesta) => {
        this.cargando = false;
        this.error =
          respuesta.status === 403
            ? 'Debes estar asignado a esta orden para registrar resultados.'
            : respuesta.status === 409
              ? 'Este análisis aún no tiene una fórmula activa disponible.'
              : 'No se pudo cargar el formulario de resultados.';
        this.cdr.markForCheck();
      },
    });
  }

  guardar(): void {
    if (!this.formulario || this.guardando || !this.etag) return;
    this.guardando = true;
    this.error = '';
    this.aviso = '';
    this.conflicto = false;
    this.api
      .guardar(
        this.formulario.resultadoId,
        this.valores,
        this.etag,
        this.formulario.formula?.id,
        this.presentacion,
      )
      .subscribe({
        next: ({ formulario, etag }) => {
          this.actualizar(formulario, etag);
          this.guardando = false;
          this.aviso = 'Avance guardado.';
          this.cdr.markForCheck();
        },
        error: (respuesta) => this.manejarError(respuesta),
      });
  }

  completar(): void {
    if (!this.formulario || this.completando || this.faltanRequeridos || !this.etag) return;
    this.completando = true;
    this.error = '';
    this.api.completar(this.ordenId, this.otAnalisisId, this.etag).subscribe({
      next: ({ formulario, etag }) => {
        this.actualizar(formulario, etag);
        this.completando = false;
        this.aviso = 'Análisis completado y avance actualizado.';
        this.cdr.markForCheck();
      },
      error: (respuesta) => this.manejarError(respuesta),
    });
  }

  iniciarCorreccion(): void {
    this.modoCorreccion = true;
    this.motivoCorreccion = '';
    this.error = '';
    this.aviso = '';
  }

  cancelarCorreccion(): void {
    this.modoCorreccion = false;
    this.motivoCorreccion = '';
    if (this.formulario) this.actualizar(this.formulario, this.etag);
  }

  corregir(): void {
    if (!this.formulario || this.corrigiendo || this.faltanRequeridos || !this.etag
      || !this.motivoCorreccion.trim()) return;
    this.corrigiendo = true;
    this.error = '';
    this.aviso = '';
    this.api.corregir(
      this.formulario.resultadoId,
      this.motivoCorreccion.trim(),
      this.valores,
      this.etag,
      this.presentacion,
    ).subscribe({
      next: ({ formulario, etag }) => {
        this.actualizar(formulario, etag);
        this.corrigiendo = false;
        this.modoCorreccion = false;
        this.motivoCorreccion = '';
        this.aviso = 'Corrección registrada con trazabilidad.';
        this.cdr.markForCheck();
      },
      error: (respuesta) => this.manejarError(respuesta),
    });
  }

  identificar(_: number, campo: { clave: string }): string {
    return campo.clave;
  }

  estadoLegible(estado: string): string {
    return estado
      .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replaceAll('_', ' ')
      .toLowerCase()
      .replace(/^./, (letra) => letra.toUpperCase());
  }

  private actualizar(formulario: FormularioResultado, etag: string): void {
    this.formulario = formulario;
    this.etag = etag;
    this.valores = Object.fromEntries(
      formulario.campos.map((campo) => [campo.clave, campo.valor ?? '']),
    );
    this.presentacion = {
      ...(formulario.presentacion ?? {
        origen: formulario.tipoCaptura === 'formula' ? 'Formula' : 'Manual',
        metodo: formulario.analisis.metodoNorma,
      }),
    };
    this.cargando = false;
    this.conflicto = false;
    this.cdr.markForCheck();
  }

  private manejarError(respuesta: { status?: number }): void {
    this.guardando = false;
    this.completando = false;
    this.corrigiendo = false;
    this.conflicto = respuesta.status === 412;
    this.error = this.conflicto
      ? 'Otra persona guardó cambios. Recarga los valores vigentes antes de continuar.'
      : respuesta.status === 422
        ? 'Revisa los valores: el servidor no pudo validarlos o calcular el resultado.'
        : 'No se pudieron guardar los resultados.';
    this.cdr.markForCheck();
  }
}
