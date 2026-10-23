import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DocumentoReferencia, DocumentosReferenciaService, TipoDocumentoReferencia } from '../../../core/services/documentos-referencia.service';

@Component({
  selector: 'app-documentos-referencia',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './documentos-referencia.component.html',
  styleUrl: './documentos-referencia.component.css',
})
export class DocumentosReferenciaComponent implements OnInit {
  private readonly api = inject(DocumentosReferenciaService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly fb = inject(FormBuilder);

  readonly cargaForm = this.fb.nonNullable.group({
    tipo: ['informe' as TipoDocumentoReferencia, Validators.required],
    observaciones: ['', Validators.maxLength(2000)],
  });
  readonly edicionForm = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.maxLength(250)]],
    tipo: ['informe' as TipoDocumentoReferencia, Validators.required],
    observaciones: ['', Validators.maxLength(2000)],
  });
  documentos: DocumentoReferencia[] = [];
  archivos: File[] = [];
  editando?: DocumentoReferencia;
  cargando = true;
  subiendo = false;
  guardando = false;
  error = '';
  aviso = '';

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando = true;
    this.api.listar().subscribe({
      next: (documentos) => { this.documentos = documentos; this.cargando = false; this.cdr.markForCheck(); },
      error: () => { this.error = 'No se pudo cargar la biblioteca de documentos.'; this.cargando = false; this.cdr.markForCheck(); },
    });
  }

  seleccionar(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    this.archivos = Array.from(entrada.files ?? []);
  }

  subir(): void {
    if (this.subiendo || this.archivos.length === 0 || this.cargaForm.invalid) return;
    this.subiendo = true; this.error = ''; this.aviso = '';
    const valor = this.cargaForm.getRawValue();
    this.api.cargar(this.archivos, valor.tipo, valor.observaciones).subscribe({
      next: (nuevos) => {
        this.documentos = [...nuevos, ...this.documentos]; this.archivos = []; this.subiendo = false;
        this.aviso = `${nuevos.length} documento(s) registrado(s) con acceso interno.`; this.cdr.markForCheck();
      },
      error: (respuesta) => { this.subiendo = false; this.error = respuesta.status === 422 ? 'Revisa el tipo de archivo y el tamaño máximo de 25 MB.' : 'No se pudieron cargar los documentos.'; this.cdr.markForCheck(); },
    });
  }

  abrirEdicion(documento: DocumentoReferencia): void {
    this.editando = documento;
    this.edicionForm.setValue({ titulo: documento.titulo, tipo: documento.tipo, observaciones: documento.observaciones ?? '' });
  }

  cancelarEdicion(): void { this.editando = undefined; }

  guardarEdicion(): void {
    if (!this.editando || this.edicionForm.invalid || this.guardando) return;
    this.guardando = true; this.error = '';
    const actualizado: DocumentoReferencia = { ...this.editando, ...this.edicionForm.getRawValue() };
    this.api.actualizar(actualizado).subscribe({
      next: (respuesta) => {
        this.documentos = this.documentos.map((documento) => documento.id === respuesta.id ? respuesta : documento);
        this.editando = undefined; this.guardando = false; this.aviso = 'Los datos del registro fueron actualizados. El archivo original permanece inmutable.'; this.cdr.markForCheck();
      },
      error: () => { this.guardando = false; this.error = 'No se pudo actualizar el registro.'; this.cdr.markForCheck(); },
    });
  }

  descargar(documento: DocumentoReferencia): void {
    this.api.descargar(documento.id).subscribe({
      next: (archivo) => {
        const url = URL.createObjectURL(archivo); const enlace = document.createElement('a');
        enlace.href = url; enlace.download = documento.nombreArchivo; enlace.click(); URL.revokeObjectURL(url);
      },
      error: () => { this.error = 'No se pudo descargar el documento o su integridad no fue verificada.'; this.cdr.markForCheck(); },
    });
  }

  tipoLegible(tipo: TipoDocumentoReferencia): string { return ({ informe: 'Informe', hojaCalculo: 'Hoja de cálculo', formato: 'Formato', otro: 'Otro' })[tipo]; }
  peso(bytes: number): string { return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`; }
}
