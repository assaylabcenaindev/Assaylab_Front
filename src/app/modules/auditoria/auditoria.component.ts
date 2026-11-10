import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import {
  EventoAuditoria,
  FiltrosAuditoria,
  OpcionesAuditoria,
  PaginaAuditoria,
} from '../../core/models/auditoria.model';
import { AuditoriaService } from '../../core/services/auditoria.service';
import { FeedbackService } from '../../core/services/feedback.service';

const FILTROS_INICIALES: FiltrosAuditoria = {
  pagina: 1,
  porPagina: 20,
  busqueda: '',
  usuario: '',
  accion: '',
  entidad: '',
  entidadId: '',
  numeroOrden: '',
  resultado: '',
  rol: '',
  tema: '',
  correlacion: '',
  desde: '',
  hasta: '',
};

@Component({
  selector: 'app-auditoria',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './auditoria.component.html',
  styleUrl: './auditoria.component.css',
})
export class AuditoriaComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auditoria = inject(AuditoriaService);
  private readonly feedback = inject(FeedbackService);

  readonly formulario = this.fb.nonNullable.group({ ...FILTROS_INICIALES });
  opciones: OpcionesAuditoria = { usuarios: [], acciones: [], entidades: [], roles: [], temas: [] };
  pagina: PaginaAuditoria | null = null;
  cargando = true;
  exportando = false;
  error = '';
  detalle: EventoAuditoria | null = null;
  filtrosAvanzados = false;

  ngOnInit(): void {
    forkJoin({ opciones: this.auditoria.opciones(), pagina: this.auditoria.consultar(this.filtros()) })
      .pipe(finalize(() => (this.cargando = false)))
      .subscribe({
        next: ({ opciones, pagina }) => { this.opciones = opciones; this.pagina = pagina; },
        error: (respuesta) => this.mostrarError(respuesta),
      });
  }

  buscar(): void {
    this.formulario.controls.pagina.setValue(1);
    this.consultar();
  }

  limpiar(): void {
    this.formulario.reset({ ...FILTROS_INICIALES });
    this.filtrosAvanzados = false;
    this.consultar();
  }

  cambiarPagina(pagina: number): void {
    if (!this.pagina || pagina < 1 || pagina > this.pagina.totalPaginas || pagina === this.pagina.pagina) return;
    this.formulario.controls.pagina.setValue(pagina);
    this.consultar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  exportar(): void {
    if (this.exportando) return;
    this.exportando = true;
    this.auditoria.exportar(this.filtros()).pipe(finalize(() => (this.exportando = false))).subscribe({
      next: (archivo) => {
        const url = URL.createObjectURL(archivo);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = `auditoria-assaylab-${new Date().toISOString().slice(0, 10)}.csv`;
        enlace.click();
        URL.revokeObjectURL(url);
        this.feedback.success('El archivo conserva los filtros aplicados.', 'Auditoría exportada');
      },
      error: (respuesta) => this.mostrarError(respuesta, 'No se pudo exportar la auditoría.'),
    });
  }

  abrirDetalle(evento: EventoAuditoria): void { this.detalle = evento; }
  cerrarDetalle(): void { this.detalle = null; }
  etiqueta(valor?: string | null): string { return (valor || 'No registrado').replaceAll('_', ' '); }

  jsonLegible(valor?: string | null): string {
    if (!valor) return 'Sin información registrada';
    try { return JSON.stringify(JSON.parse(valor), null, 2); } catch { return valor; }
  }

  rastreo(evento: EventoAuditoria): string {
    return evento.idCorrelacion || evento.id.slice(0, 8).toUpperCase();
  }

  private consultar(): void {
    this.cargando = true;
    this.error = '';
    this.auditoria.consultar(this.filtros()).pipe(finalize(() => (this.cargando = false))).subscribe({
      next: (pagina) => (this.pagina = pagina),
      error: (respuesta) => this.mostrarError(respuesta),
    });
  }

  private filtros(): FiltrosAuditoria {
    return this.formulario.getRawValue() as FiltrosAuditoria;
  }

  private mostrarError(respuesta: any, predeterminado = 'No se pudo consultar la trazabilidad.'): void {
    this.error = respuesta?.error?.detail ?? respuesta?.error?.title ?? predeterminado;
    this.feedback.error(this.error, 'Consulta de auditoría');
  }
}
