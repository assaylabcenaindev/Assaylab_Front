import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { DecisionCotizacionPortal, DecisionSolicitudPortal, PortalCotizacionDetalle, PortalProcesoDetalle } from '../../../core/models/portal.model';
import { PortalService } from '../../../core/services/portal.service';

@Component({
  selector: 'app-proceso-portal-detalle', standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './proceso-portal-detalle.component.html', styleUrl: './proceso-portal-detalle.component.css',
})
export class ProcesoPortalDetalleComponent implements OnInit {
  private readonly portal = inject(PortalService); private readonly cdr = inject(ChangeDetectorRef);
  readonly numeroOrden = inject(ActivatedRoute).snapshot.paramMap.get('numeroOrden') ?? '';
  proceso?: PortalProcesoDetalle; cotizacion?: PortalCotizacionDetalle;
  comentario = ''; cargando = true; respondiendo = false; descargando = false; error = ''; aviso = '';
  comentarioSolicitud = ''; respondiendoSolicitud = false;
  private claveIdempotencia?: string; private decisionPendiente?: DecisionCotizacionPortal;
  private claveSolicitud?: string; private decisionSolicitudPendiente?: DecisionSolicitudPortal;

  ngOnInit(): void { this.cargar(); }
  cargar(): void {
    this.cargando = true; this.error = '';
    this.portal.obtenerProceso(this.numeroOrden).pipe(finalize(() => { this.cargando = false; this.cdr.markForCheck(); }))
      .subscribe({
        next: (proceso) => { this.proceso = proceso; this.cotizacion = proceso.cotizaciones[0]; this.cdr.markForCheck(); },
        error: (error) => { this.error = error.status === 404 ? 'No encontramos este proceso en tu cuenta.' : 'No pudimos cargar el proceso.'; this.cdr.markForCheck(); },
      });
  }
  seleccionar(cotizacion: PortalCotizacionDetalle): void { this.cotizacion = cotizacion; this.comentario = ''; this.aviso = ''; this.error = ''; this.reiniciarOperacion(); }
  responderSolicitud(decision: DecisionSolicitudPortal): void {
    const solicitud = this.proceso?.solicitud; const comentario = this.comentarioSolicitud.trim();
    if (!solicitud?.puedeResponder || this.respondiendoSolicitud) return;
    if (decision === 'CORREGIR' && !comentario) { this.error = 'Indica qué información debe corregir el laboratorio.'; return; }
    if (decision === 'APROBAR' && !window.confirm('¿Confirmas que la solicitud está correcta y puede pasar a cotización?')) return;
    if (decision === 'RECHAZAR' && !window.confirm('El proceso quedará dado de baja. ¿Deseas continuar?')) return;
    if (this.decisionSolicitudPendiente !== decision) { this.claveSolicitud = crypto.randomUUID(); this.decisionSolicitudPendiente = decision; }
    this.respondiendoSolicitud = true; this.error = ''; this.aviso = '';
    this.portal.responderSolicitud(solicitud.id, decision, comentario || undefined, this.claveSolicitud!)
      .pipe(finalize(() => { this.respondiendoSolicitud = false; this.cdr.markForCheck(); }))
      .subscribe({
        next: (respuesta) => {
          solicitud.estadoRevision = respuesta.estado; solicitud.comentario = respuesta.comentario;
          solicitud.respondidaEn = respuesta.respondidaEn; solicitud.puedeResponder = false;
          this.aviso = decision === 'APROBAR'
            ? 'Solicitud aprobada. El laboratorio ya puede preparar la cotización.'
            : decision === 'CORREGIR'
              ? 'Tus observaciones fueron enviadas al laboratorio.'
              : 'La solicitud fue rechazada y el proceso quedó dado de baja.';
          this.claveSolicitud = undefined; this.decisionSolicitudPendiente = undefined; this.cdr.markForCheck();
        },
        error: (error) => {
          if (error.status === 409) { this.aviso = 'La solicitud cambió. Actualizamos la información.'; this.cargar(); }
          else if (error.status === 422) this.error = 'Revisa la decisión y el comentario antes de continuar.';
          else this.error = 'No pudimos registrar tu respuesta. Puedes reintentar sin duplicarla.';
          this.cdr.markForCheck();
        },
      });
  }
  responder(decision: DecisionCotizacionPortal): void {
    const cotizacion = this.cotizacion; const comentario = this.comentario.trim();
    if (!cotizacion?.puedeResponder || this.respondiendo) return;
    if (decision === 'RECOTIZAR' && !comentario) { this.error = 'Explica qué información o cambio necesitas para solicitar una recotización.'; return; }
    if (decision === 'APROBAR' && !window.confirm('¿Confirmas que apruebas esta cotización?')) return;
    if (decision === 'RECHAZAR' && !window.confirm('El rechazo es definitivo. ¿Deseas continuar?')) return;
    if (this.decisionPendiente !== decision) { this.claveIdempotencia = crypto.randomUUID(); this.decisionPendiente = decision; }
    this.respondiendo = true; this.error = ''; this.aviso = '';
    this.portal.responderCotizacion(cotizacion.id, decision, comentario || undefined, this.claveIdempotencia!)
      .pipe(finalize(() => { this.respondiendo = false; this.cdr.markForCheck(); }))
      .subscribe({
        next: (respuesta) => {
          cotizacion.decision = respuesta.decision; cotizacion.comentarioRespuesta = respuesta.comentario;
          cotizacion.respondidaEn = respuesta.respondidaEn; cotizacion.puedeResponder = false;
          this.aviso = 'Tu respuesta fue registrada.'; this.reiniciarOperacion(); this.cdr.markForCheck();
        },
        error: (error) => {
          if (error.status === 409) { this.aviso = 'El proceso cambió. Actualizamos la información antes de que vuelvas a responder.'; this.cargar(); }
          else if (error.status === 422) this.error = 'Revisa la decisión y el comentario antes de continuar.';
          else this.error = 'No pudimos registrar tu respuesta. Puedes reintentar sin duplicarla.';
          this.cdr.markForCheck();
        },
      });
  }
  descargar(): void {
    const cotizacion = this.cotizacion; if (!cotizacion?.documentoDisponible || this.descargando) return;
    this.descargando = true; this.error = '';
    this.portal.descargarCotizacion(cotizacion.id)
      .pipe(finalize(() => { this.descargando = false; this.cdr.markForCheck(); }))
      .subscribe({ next: (archivo) => {
        const url = URL.createObjectURL(archivo); const enlace = document.createElement('a');
        enlace.href = url; enlace.download = `cotizacion-${this.numeroOrden}-V${cotizacion.numeroVersion}.pdf`;
        enlace.click(); URL.revokeObjectURL(url); this.aviso = 'Cotización descargada.'; this.cdr.markForCheck();
      }, error: (error) => { this.error = error.status === 409 ? 'El documento no superó la verificación de integridad.' : 'No pudimos descargar la cotización.'; this.cdr.markForCheck(); } });
  }
  estado(valor: string): string { return valor.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').toLowerCase().replace(/^./, (x) => x.toUpperCase()); }
  private reiniciarOperacion(): void { this.claveIdempotencia = undefined; this.decisionPendiente = undefined; }
}
