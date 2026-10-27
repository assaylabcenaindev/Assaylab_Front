import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  PlantillaDocumentoRespuesta,
  PlantillasDocumentoService,
  TipoPlantillaDocumento,
} from '../../../core/services/plantillas-documento.service';

@Component({
  selector: 'app-plantillas',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './plantillas.component.html',
  styleUrl: './plantillas.component.css',
})
export class PlantillasComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PlantillasDocumentoService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly formulario = this.fb.nonNullable.group({
    tipo: ['cotizacion' as TipoPlantillaDocumento, Validators.required],
    nombre: ['Cotización institucional', Validators.required],
    organizacion: ['Laboratorio CENAIN AssayLab Cía. Ltda.', Validators.required],
    titulo: ['COTIZACIÓN', Validators.required],
    aviso: ['Documento generado por AssayLab.', Validators.required],
    subtitulo: ['Laboratorio de ensayo', Validators.required],
    colorPrimario: ['#718700', [Validators.required, Validators.pattern(/^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/)]],
    piePagina: ['Laboratorio CENAIN AssayLab Cía. Ltda. · Quito, Ecuador', Validators.required],
    responsable: ['Responsable técnico', Validators.required],
    cargoResponsable: ['Responsable del laboratorio', Validators.required],
    descripcionLaboratorio: ['Análisis Físico - Químico y Microbiológico de Alimentos y Aguas. Servicios Profesionales'],
    tituloComplementario: [''],
    notaAcreditacion: [''],
    codigoFormato: [''],
    contactoPie: [''],
  });

  plantillas: PlantillaDocumentoRespuesta[] = [];
  cargando = true;
  guardando = false;
  previsualizando = false;
  activandoId?: string;
  error = '';
  aviso = '';

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.api.listar().subscribe({
      next: (plantillas) => {
        this.plantillas = [...plantillas].sort((a, b) => b.numeroVersion - a.numeroVersion);
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false;
        this.error = 'No se pudieron cargar las plantillas.';
        this.cdr.markForCheck();
      },
    });
  }

  crear(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid || this.guardando) return;
    const { nombre, tipo, configuracion } = this.datosFormulario();
    this.guardando = true;
    this.error = '';
    this.aviso = '';
    this.api.crear(nombre.trim(), configuracion, tipo).subscribe({
      next: (plantilla) => {
        this.guardando = false;
        this.aviso = `Plantilla V${plantilla.numeroVersion} creada como histórica. Actívala cuando esté revisada.`;
        this.cargar();
      },
      error: (respuesta) => {
        this.guardando = false;
        this.error = respuesta.status === 422
          ? 'La configuración no es válida. Revisa todos los campos y el color hexadecimal.'
          : respuesta.status === 409
            ? 'Otra sesión creó primero esta versión. Actualiza el listado e inténtalo de nuevo.'
            : 'No se pudo crear la plantilla.';
        this.cdr.markForCheck();
      },
    });
  }

  previsualizar(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid || this.previsualizando) return;
    const { nombre, tipo, configuracion } = this.datosFormulario();
    if (tipo === 'informeResultados') {
      this.error = 'La vista previa del informe se genera desde Informes de resultados con los datos reales de una orden.';
      return;
    }
    this.previsualizando = true;
    this.error = '';
    this.api.vistaPrevia(nombre.trim(), configuracion, tipo).subscribe({
      next: (archivo) => {
        const url = URL.createObjectURL(archivo);
        window.open(url, '_blank', 'noopener,noreferrer');
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
        this.previsualizando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.previsualizando = false;
        this.error = 'No se pudo generar la vista previa. Revisa la plantilla y confirma que exista un documento de ese tipo registrado.';
        this.cdr.markForCheck();
      },
    });
  }

  private datosFormulario() {
    const { nombre, tipo, descripcionLaboratorio, tituloComplementario, notaAcreditacion,
      codigoFormato, contactoPie, ...base } = this.formulario.getRawValue();
    const configuracion = tipo === 'informeResultados'
      ? { ...base, descripcionLaboratorio, tituloComplementario, notaAcreditacion, codigoFormato, contactoPie }
      : base;
    return { nombre, tipo, configuracion };
  }

  cambiarTipo(): void {
    const tipo = this.formulario.controls.tipo.value;
    const valores = tipo === 'cotizacion'
      ? { nombre: 'Cotización institucional', titulo: 'COTIZACIÓN' }
      : tipo === 'ordenTrabajo'
        ? { nombre: 'Orden de trabajo institucional', titulo: 'ORDEN DE TRABAJO' }
        : { nombre: 'Informe de resultados institucional', titulo: 'INFORME DE RESULTADOS' };
    this.formulario.patchValue(valores);
  }

  tipoLegible(tipo: TipoPlantillaDocumento): string {
    return tipo === 'cotizacion' ? 'Cotización' : tipo === 'ordenTrabajo' ? 'Orden de trabajo' : 'Informe de resultados';
  }

  activar(plantilla: PlantillaDocumentoRespuesta): void {
    if (plantilla.activa || this.activandoId || !confirm(`¿Activar la plantilla V${plantilla.numeroVersion} "${plantilla.nombre}"?`)) return;
    this.activandoId = plantilla.id;
    this.error = '';
    this.aviso = '';
    this.api.activar(plantilla.id).subscribe({
      next: () => {
        this.activandoId = undefined;
        this.aviso = `Plantilla V${plantilla.numeroVersion} activada. Solo afectará documentos nuevos.`;
        this.cargar();
      },
      error: (respuesta) => {
        this.activandoId = undefined;
        this.error = respuesta.status === 422
          ? 'La versión no puede activarse porque su configuración dejó de ser válida.'
          : respuesta.status === 409
            ? 'La plantilla cambió en otra sesión. Actualiza antes de reintentar.'
            : respuesta.status === 404
              ? 'La plantilla ya no existe.'
              : 'No se pudo activar la plantilla.';
        this.cdr.markForCheck();
      },
    });
  }
}
