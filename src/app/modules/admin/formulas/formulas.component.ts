import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import {
  FormulaVersionRespuesta,
  FormulasService,
  VariableFormula,
} from '../../../core/services/formulas.service';

interface AnalisisFormula {
  id: string;
  codigo: string;
  nombre: string;
  unidad: string;
  tieneFormula: boolean;
}

@Component({
  selector: 'app-formulas',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './formulas.component.html',
  styleUrl: './formulas.component.css',
})
export class FormulasComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly api = inject(FormulasService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly formulario = this.fb.nonNullable.group({
    analisisId: ['', Validators.required],
    expresion: ['', [Validators.required, Validators.maxLength(2000)]],
    unidadResultado: ['', [Validators.required, Validators.maxLength(50)]],
    escalaResultado: [4, [Validators.required, Validators.min(0), Validators.max(12)]],
    variables: this.fb.array([this.crearVariable()]),
  });

  analisis: AnalisisFormula[] = [];
  versiones: FormulaVersionRespuesta[] = [];
  valoresPrueba: Record<string, string> = {};
  versionPrueba?: FormulaVersionRespuesta;
  resultadoPrueba = '';
  versionBase?: number;
  cargando = true;
  guardando = false;
  procesandoId?: string;
  error = '';
  aviso = '';

  get variables(): FormArray { return this.formulario.controls.variables; }

  ngOnInit(): void {
    this.http.get<AnalisisFormula[]>('/api/v1/catalogo/analisis').subscribe({
      next: (analisis) => {
        this.analisis = analisis.filter((item) => item.tieneFormula);
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false;
        this.error = 'No se pudieron cargar los análisis configurables.';
        this.cdr.markForCheck();
      },
    });
  }

  seleccionarAnalisis(): void {
    const id = this.formulario.controls.analisisId.value;
    const seleccionado = this.analisis.find((item) => item.id === id);
    this.versionBase = undefined;
    this.formulario.patchValue({
      expresion: '',
      unidadResultado: seleccionado?.unidad ?? '',
      escalaResultado: 4,
    });
    this.variables.clear();
    this.variables.push(this.crearVariable());
    this.versionPrueba = undefined;
    this.resultadoPrueba = '';
    this.cargarVersiones(id);
  }

  agregarVariable(): void { this.variables.push(this.crearVariable()); }

  quitarVariable(indice: number): void {
    if (this.variables.length > 1) this.variables.removeAt(indice);
  }

  crear(): void {
    this.formulario.markAllAsTouched();
    const variables = this.variables.getRawValue() as VariableFormula[];
    const nombres = variables.map((variable) => variable.nombre.trim().toLocaleLowerCase());
    if (new Set(nombres).size !== nombres.length) {
      this.error = 'Cada variable debe tener un nombre único.';
      return;
    }
    if (this.formulario.invalid || this.guardando) return;
    const valor = this.formulario.getRawValue();
    this.guardando = true;
    this.error = '';
    this.aviso = '';
    this.api.crear({
      analisisId: valor.analisisId,
      expresion: valor.expresion.trim(),
      unidadResultado: valor.unidadResultado.trim(),
      escalaResultado: valor.escalaResultado,
      variables: valor.variables.map((variable) => ({
        nombre: variable.nombre.trim(),
        etiqueta: variable.etiqueta.trim(),
        unidad: variable.unidad.trim(),
        tipo: 'decimal',
      })),
    }).subscribe({
      next: (version) => {
        this.guardando = false;
        this.aviso = `Versión V${version.numeroVersion} creada como borrador.`;
        this.cargarVersiones(valor.analisisId);
      },
      error: (respuesta) => {
        this.guardando = false;
        this.error = respuesta.status === 422
          ? 'La expresión o sus variables no son válidas.'
          : respuesta.status === 409
            ? 'Otra sesión creó una versión. Actualiza el listado.'
            : 'No se pudo crear la fórmula.';
        this.cdr.markForCheck();
      },
    });
  }

  prepararPrueba(version: FormulaVersionRespuesta): void {
    this.versionPrueba = version;
    this.valoresPrueba = Object.fromEntries(version.variables.map((variable) => [variable.nombre, '']));
    this.resultadoPrueba = '';
    this.error = '';
  }

  usarComoBase(version: FormulaVersionRespuesta): void {
    this.versionBase = version.numeroVersion;
    this.formulario.patchValue({
      analisisId: version.analisisId,
      expresion: version.expresion,
      unidadResultado: version.unidadResultado,
      escalaResultado: version.escalaResultado,
    });
    this.variables.clear();
    for (const variable of version.variables) this.variables.push(this.crearVariable(variable));
    this.aviso = `V${version.numeroVersion} cargada. Guarda para crear una versión nueva sin modificar la anterior.`;
    this.error = '';
  }

  actualizarValor(nombre: string, valor: string): void {
    this.valoresPrueba = { ...this.valoresPrueba, [nombre]: valor };
  }

  probar(): void {
    if (!this.versionPrueba || this.procesandoId) return;
    if (Object.values(this.valoresPrueba).some((valor) => !valor.trim())) {
      this.error = 'Ingresa todos los valores de prueba.';
      return;
    }
    const id = this.versionPrueba.id;
    this.procesandoId = id;
    this.error = '';
    this.api.probar(id, this.valoresPrueba).subscribe({
      next: (resultado) => {
        this.procesandoId = undefined;
        this.resultadoPrueba = `${resultado.resultado} ${resultado.unidad}`.trim();
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.procesandoId = undefined;
        this.error = respuesta.status === 422
          ? 'No se pudo calcular: revisa variables, división por cero y expresión.'
          : 'No se pudo ejecutar la prueba.';
        this.cdr.markForCheck();
      },
    });
  }

  activar(version: FormulaVersionRespuesta): void {
    if (version.estado === 'activa' || this.procesandoId || !confirm(`¿Activar la fórmula V${version.numeroVersion}?`)) return;
    this.procesandoId = version.id;
    this.error = '';
    this.api.activar(version.id).subscribe({
      next: () => {
        this.procesandoId = undefined;
        this.aviso = `Fórmula V${version.numeroVersion} activada para cálculos nuevos.`;
        this.cargarVersiones(version.analisisId);
      },
      error: (respuesta) => {
        this.procesandoId = undefined;
        this.error = respuesta.status === 409
          ? 'La versión cambió en otra sesión. Actualiza antes de reintentar.'
          : respuesta.status === 422
            ? 'La fórmula no supera la validación del servidor.'
            : 'No se pudo activar la fórmula.';
        this.cdr.markForCheck();
      },
    });
  }

  private cargarVersiones(analisisId: string): void {
    if (!analisisId) { this.versiones = []; return; }
    this.api.listar(analisisId).subscribe({
      next: (versiones) => {
        this.versiones = [...versiones].sort((a, b) => b.numeroVersion - a.numeroVersion);
        this.cdr.markForCheck();
      },
      error: () => { this.error = 'No se pudieron cargar las versiones.'; this.cdr.markForCheck(); },
    });
  }

  private crearVariable(variable?: VariableFormula) {
    return this.fb.nonNullable.group({
      nombre: [variable?.nombre ?? '', [Validators.required, Validators.pattern(/^[A-Za-z][A-Za-z0-9_]*$/)]],
      etiqueta: [variable?.etiqueta ?? '', [Validators.required, Validators.maxLength(100)]],
      unidad: [variable?.unidad ?? '', [Validators.required, Validators.maxLength(50)]],
      tipo: ['decimal' as const],
    });
  }
}
