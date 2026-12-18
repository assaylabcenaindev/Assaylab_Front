import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, interval, Observable, Subscription, timeout } from 'rxjs';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { DialogoAccesibleDirective } from '../../../shared/directives/dialogo-accesible.directive';
import { DecisionCotizacionPortal, DecisionSolicitudPortal, PortalCotizacionDetalle, PortalProcesoDetalle } from '../../../core/models/portal.model';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SeguimientoProcesoComponent } from '../../../shared/components/seguimiento-proceso/seguimiento-proceso.component';
import { PortalService } from '../../../core/services/portal.service';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';
import { FechaAppPipe } from '../../../shared/fecha-app.pipe';

@Component({
  selector: 'app-proceso-portal-detalle', standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SeguimientoProcesoComponent, FechaAppPipe, DialogoAccesibleDirective],
  templateUrl: './proceso-portal-detalle.component.html', styleUrl: './proceso-portal-detalle.component.css',
})
export class ProcesoPortalDetalleComponent implements OnInit {
  private readonly portal = inject(PortalService); private readonly cdr = inject(ChangeDetectorRef);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly sanitizer = inject(DomSanitizer);
  vistaPdf?: { titulo: string; url: SafeResourceUrl };
  private urlPdf?: string;
  readonly numeroOrden = inject(ActivatedRoute).snapshot.paramMap.get('numeroOrden') ?? '';
  proceso?: PortalProcesoDetalle; cotizacion?: PortalCotizacionDetalle;
  comentario = ''; cargando = true; respondiendo = false; descargando = false; error = ''; aviso = '';
  comentarioSolicitud = ''; respondiendoSolicitud = false;
  private readonly destroyRef = inject(DestroyRef);
  private peticion?: Subscription;
  private actualizando = false;
  comentarioInforme = ''; respondiendoInforme = false;
  private claveIdempotencia?: string; private decisionPendiente?: DecisionCotizacionPortal;
  private claveSolicitud?: string; private decisionSolicitudPendiente?: DecisionSolicitudPortal;

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.cerrarPdf());
    this.cargar();
    interval(20000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (!this.actualizando && !this.respondiendo && !this.respondiendoSolicitud && !this.respondiendoInforme
        && !this.descargando && !this.comentario.trim() && !this.comentarioSolicitud.trim() && !this.comentarioInforme.trim()) this.cargar(true);
    });
  }
  cargar(silencioso = false): void {
    this.peticion?.unsubscribe();
    this.cargando = !silencioso && !this.proceso; this.actualizando = true; this.error = '';
    const seleccionada = this.cotizacion?.id;
    this.peticion = this.portal.obtenerProceso(this.numeroOrden).pipe(timeout(25000), takeUntilDestroyed(this.destroyRef), finalize(() => { this.cargando = false; this.actualizando = false; this.cdr.markForCheck(); }))
      .subscribe({
        next: (proceso) => { this.proceso = proceso; this.cotizacion = proceso.cotizaciones.find(x => x.id === seleccionada) ?? proceso.cotizaciones[0]; this.cdr.markForCheck(); },
        error: (error) => { this.error = error.status === 404 ? 'No encontramos este proceso en tu cuenta.' : 'No pudimos cargar el proceso.'; this.cdr.markForCheck(); },
      });
  }
  seleccionar(cotizacion: PortalCotizacionDetalle): void { this.cotizacion = cotizacion; this.comentario = ''; this.aviso = ''; this.error = ''; this.reiniciarOperacion(); }
  async responderSolicitud(decision: DecisionSolicitudPortal): Promise<void> {
    const solicitud = this.proceso?.solicitud; const comentario = this.comentarioSolicitud.trim();
    if (!solicitud?.puedeResponder || this.respondiendoSolicitud) return;
    if (decision === 'CORREGIR' && !comentario) { this.error = 'Indica qué información debe corregir el laboratorio.'; return; }
    if (decision === 'APROBAR') {
      const aprobar = await this.confirmacion.confirmar({
        titulo: 'Aprobar solicitud de análisis',
        mensaje: '¿Confirmas que la solicitud está correcta y puede pasar a cotización?',
        detalle: 'El laboratorio quedará habilitado para preparar la cotización.',
        textoConfirmar: 'Aprobar solicitud',
      });
      if (!aprobar) return;
    }
    if (decision === 'RECHAZAR') {
      const rechazar = await this.confirmacion.confirmar({
        titulo: 'Rechazar solicitud',
        mensaje: 'El proceso quedará dado de baja.',
        detalle: 'El laboratorio conservará el historial de la solicitud para su trazabilidad.',
        textoConfirmar: 'Rechazar solicitud',
        tono: 'peligro',
      });
      if (!rechazar) return;
    }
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
          this.claveSolicitud = undefined; this.decisionSolicitudPendiente = undefined; this.comentarioSolicitud = ''; this.refrescarSeguimiento(); this.cdr.markForCheck();
        },
        error: (error) => {
          if (error.status === 409) { this.aviso = 'La solicitud cambió. Actualizamos la información.'; this.cargar(); }
          else if (error.status === 422) this.error = 'Revisa la decisión y el comentario antes de continuar.';
          else this.error = 'No pudimos registrar tu respuesta. Puedes reintentar sin duplicarla.';
          this.cdr.markForCheck();
        },
      });
  }
  async responder(decision: DecisionCotizacionPortal): Promise<void> {
    const cotizacion = this.cotizacion; const comentario = this.comentario.trim();
    if (!cotizacion?.puedeResponder || this.respondiendo) return;
    if (decision === 'RECOTIZAR' && !comentario) { this.error = 'Explica qué información o cambio necesitas para solicitar una recotización.'; return; }
    if (decision === 'APROBAR') {
      const aprobar = await this.confirmacion.confirmar({
        titulo: 'Aprobar cotización',
        mensaje: '¿Confirmas que apruebas esta cotización?',
        detalle: 'La respuesta será registrada en el historial comercial del proceso.',
        textoConfirmar: 'Aprobar cotización',
      });
      if (!aprobar) return;
    }
    if (decision === 'RECHAZAR') {
      const rechazar = await this.confirmacion.confirmar({
        titulo: 'Rechazar cotización',
        mensaje: 'El rechazo de esta cotización es definitivo.',
        detalle: 'El laboratorio conservará la cotización y tu respuesta como parte de la trazabilidad.',
        textoConfirmar: 'Rechazar cotización',
        tono: 'peligro',
      });
      if (!rechazar) return;
    }
    if (this.decisionPendiente !== decision) { this.claveIdempotencia = crypto.randomUUID(); this.decisionPendiente = decision; }
    this.respondiendo = true; this.error = ''; this.aviso = '';
    this.portal.responderCotizacion(cotizacion.id, decision, comentario || undefined, this.claveIdempotencia!)
      .pipe(finalize(() => { this.respondiendo = false; this.cdr.markForCheck(); }))
      .subscribe({
        next: (respuesta) => {
          cotizacion.decision = respuesta.decision; cotizacion.comentarioRespuesta = respuesta.comentario;
          cotizacion.respondidaEn = respuesta.respondidaEn; cotizacion.puedeResponder = false;
          this.aviso = 'Tu respuesta fue registrada.'; this.comentario = ''; this.reiniciarOperacion(); this.refrescarSeguimiento(); this.cdr.markForCheck();
        },
        error: (error) => {
          if (error.status === 409) { this.aviso = 'El proceso cambió. Actualizamos la información antes de que vuelvas a responder.'; this.cargar(); }
          else if (error.status === 422) this.error = 'Revisa la decisión y el comentario antes de continuar.';
          else this.error = 'No pudimos registrar tu respuesta. Puedes reintentar sin duplicarla.';
          this.cdr.markForCheck();
        },
      });
  }
  verSolicitud(): void {
    const solicitud = this.proceso?.solicitud;
    if (!solicitud?.numeroRevision || this.descargando) return;
    this.abrirPdf('Solicitud de análisis', this.portal.descargarSolicitud(solicitud.id));
  }

  verCotizacion(): void {
    if (!this.cotizacion?.documentoDisponible || this.descargando) return;
    this.abrirPdf(`Cotización V${this.cotizacion.numeroVersion}`, this.portal.descargarCotizacion(this.cotizacion.id));
  }

  verInforme(vistaPrevia = false): void {
    const informe = this.proceso?.seguimiento?.informe;
    if (!informe || this.descargando || !(vistaPrevia ? informe.vistaPreviaDisponible : informe.documentoDisponible)) return;
    this.abrirPdf(vistaPrevia ? 'Vista previa del informe' : 'Informe final', vistaPrevia
      ? this.portal.descargarVistaPreviaInforme(informe.id) : this.portal.descargarInforme(informe.id));
  }

  cerrarPdf(): void {
    this.vistaPdf = undefined;
    if (this.urlPdf) URL.revokeObjectURL(this.urlPdf);
    this.urlPdf = undefined;
  }

  private abrirPdf(titulo: string, documento: Observable<Blob>): void {
    this.descargando = true;
    this.error = '';
    documento.pipe(timeout(30000), takeUntilDestroyed(this.destroyRef), finalize(() => {
      this.descargando = false;
      this.cdr.markForCheck();
    })).subscribe({
      next: archivo => {
        this.cerrarPdf();
        this.urlPdf = URL.createObjectURL(archivo);
        this.vistaPdf = { titulo, url: this.sanitizer.bypassSecurityTrustResourceUrl(this.urlPdf) };
      },
      error: () => { this.error = 'No pudimos abrir el PDF. Actualiza el proceso y vuelve a intentarlo.'; },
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
  private refrescarSeguimiento(): void {
    this.portal.obtenerProceso(this.numeroOrden).pipe(timeout(25000), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (actual) => {
        if (this.proceso) {
          this.proceso.estado = actual.estado; this.proceso.seguimiento = actual.seguimiento;
          this.proceso.lineaTiempo = actual.lineaTiempo; this.proceso.actualizadoEn = actual.actualizadoEn;
        }
        this.cdr.markForCheck();
      }, error: () => { /* La respuesta ya se registró; el refresco periódico recuperará el seguimiento. */ },
    });
  }
  descargarInforme(vistaPrevia = false): void {
    const informe = this.proceso?.seguimiento?.informe;
    if (!informe || this.descargando) return;
    this.descargando = true; this.error = '';
    const peticion = vistaPrevia ? this.portal.descargarVistaPreviaInforme(informe.id) : this.portal.descargarInforme(informe.id);
    peticion.pipe(timeout(30000), takeUntilDestroyed(this.destroyRef), finalize(() => { this.descargando = false; this.cdr.markForCheck(); })).subscribe({
      next: (archivo) => {
        const url = URL.createObjectURL(archivo); const enlace = document.createElement('a'); enlace.href = url;
        enlace.download = `${vistaPrevia ? 'vista-previa' : 'informe-final'}-${this.numeroOrden}-v${informe.numeroVersion}.pdf`; enlace.click(); URL.revokeObjectURL(url);
      }, error: () => { this.error = 'No pudimos descargar el documento. Actualiza el proceso y vuelve a intentarlo.'; this.cdr.markForCheck(); },
    });
  }
  async corregirInforme(): Promise<void> {
    const informe = this.proceso?.seguimiento?.informe;
    const motivo = this.comentarioInforme.trim();
    if (!informe?.vistaPreviaDisponible || this.respondiendoInforme) return;
    if (!motivo) { this.error = 'Describe qué información del informe debe revisar el laboratorio.'; return; }
    if (!await this.confirmacion.confirmar({ titulo: 'Enviar observaciones del informe', mensaje: '¿Deseas solicitar estos cambios al laboratorio?', detalle: motivo, textoConfirmar: 'Enviar observaciones' })) return;
    this.respondiendoInforme = true; this.error = '';
    this.portal.solicitarCorreccionInforme(informe.id, motivo).pipe(timeout(30000), takeUntilDestroyed(this.destroyRef), finalize(() => { this.respondiendoInforme = false; this.cdr.markForCheck(); })).subscribe({
      next: () => { this.comentarioInforme = ''; this.aviso = 'Tus observaciones se enviaron al laboratorio. Podrás consultar aquí el avance de la corrección.'; this.cargar(true); },
      error: (error) => { this.error = error.status === 409 ? 'La versión del informe cambió. Actualiza el proceso antes de volver a responder.' : 'No pudimos enviar tus observaciones. Puedes volver a intentarlo.'; this.cdr.markForCheck(); },
    });
  }
  estado(valor: string): string { return valor.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').toLowerCase().replace(/^./, (x) => x.toUpperCase()); }
  private reiniciarOperacion(): void { this.claveIdempotencia = undefined; this.decisionPendiente = undefined; }
}
