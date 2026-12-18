import { crearConteosBandejas } from '../../core/services/conteos-bandejas';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnDestroy, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, timeout } from 'rxjs';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CotizacionesService } from '../../core/services/cotizaciones.service';
import { AuthService } from '../../core/services/auth.service';
import { ProcesoInterno, ProcesosService } from '../../core/services/procesos.service';
import { FechaInputComponent } from '../../shared/fecha-input.component';
import { DialogoAccesibleDirective } from '../../shared/directives/dialogo-accesible.directive';

@Component({
  selector: 'app-procesos',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, FechaInputComponent, DialogoAccesibleDirective],
  templateUrl: './procesos.component.html',
  styleUrl: './procesos.component.css',
})
export class ProcesosComponent implements OnInit, OnDestroy {
  readonly conteosBandejas = crearConteosBandejas('procesos');
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ProcesosService);
  private readonly cotizaciones = inject(CotizacionesService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly sanitizer = inject(DomSanitizer);
  readonly finalizadas = this.route?.snapshot.data['bandeja'] === 'finalizadas';
  pdfSeleccionado?: ProcesoInterno;
  vistaPdf?: SafeResourceUrl;
  cargandoPdf = false;
  private urlPdf?: string;
  private consultaPdf?: Subscription;

  private readonly destroyRef = inject(DestroyRef);
  private consulta?: Subscription;

  readonly filtros = this.fb.nonNullable.group({ nombre: [''], identificacion: [''], numeroOrden: [''], estado: ['TODOS'] });
  items: ProcesoInterno[] = [];
  total = 0;
  page = 1;
  readonly pageSize = 20;
  cargando = false;
  accionandoId?: string;
  motivo = '';
  seleccionado?: ProcesoInterno;
  pagoSeleccionado?: ProcesoInterno;
  pago = { pagado: true, fecha: new Date().toISOString().slice(0, 10), referencia: '', observacion: '' };
  aviso = '';
  error = '';
  private clavesVersion = new Map<string, string>();
  private clavesPago = new Map<string, string>();

  ngOnInit(): void {
    this.conteosBandejas.actualizar();
    this.buscar();
  }
  ngOnDestroy(): void { this.cerrarPdf(); }

  buscar(page = 1): void {
    this.consulta?.unsubscribe();
    this.cargando = true;
    this.error = '';
    const filtros = this.filtros.getRawValue();
    this.consulta = this.api.listar({ ...filtros, bandeja: this.finalizadas ? 'finalizadas' : 'seguimiento',
      page, pageSize: this.pageSize }).pipe(
      timeout(15000), takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (respuesta) => {
        this.items = respuesta.items;
        this.total = respuesta.total;
        this.page = respuesta.page;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false;
        this.error = this.finalizadas ? 'No se pudo consultar el historial de cotizaciones.' : 'No se pudieron consultar las cotizaciones en seguimiento.';
        this.cdr.markForCheck();
      },
    });
  }

  limpiar(): void { this.filtros.reset(); this.buscar(1); }

  abrirCotizacion(proceso: ProcesoInterno): void {
    this.router.navigate(['/cotizacion'], { queryParams: { numeroOrden: proceso.numeroOrden } });
  }

  prepararVersion(proceso: ProcesoInterno): void {
    if (this.finalizadas || proceso.pagado || !proceso.cotizacionId || !proceso.version || proceso.estadoCotizacion?.toLowerCase() !== 'emitida') return;
    this.seleccionado = proceso;
    this.motivo = proceso.decisionCliente === 'RECOTIZAR' ? proceso.comentarioCliente ?? '' : '';
    this.aviso = '';
    this.error = '';
  }

  crearVersion(): void {
    if (this.accionandoId || this.finalizadas) return;
    const proceso = this.seleccionado;
    const motivo = this.motivo.trim();
    if (!proceso?.cotizacionId || !proceso.version || !motivo) {
      this.error = 'Indica el motivo de la nueva versión.';
      return;
    }
    const clave = this.clavesVersion.get(proceso.cotizacionId) ?? crypto.randomUUID();
    this.clavesVersion.set(proceso.cotizacionId, clave);
    this.accionandoId = proceso.cotizacionId;
    this.cotizaciones.crearNuevaVersion(proceso.cotizacionId, proceso.version, motivo, clave).subscribe({
      next: () => {
        this.clavesVersion.delete(proceso.cotizacionId!);
        this.accionandoId = undefined;
        this.seleccionado = undefined;
        this.aviso = `Nueva versión preparada para ${proceso.numeroOrden}.`;
        this.router.navigate(['/cotizacion'], { queryParams: { numeroOrden: proceso.numeroOrden } });
      },
      error: (error) => {
        this.accionandoId = undefined;
        this.error = error.status === 409 ? 'El proceso ya tiene un borrador o su estado cambió.' : 'No se pudo crear la nueva versión.';
        this.cdr.markForCheck();
      },
    });
  }

  reenviar(proceso: ProcesoInterno): void {
    this.prepararVersion(proceso);
    if (this.seleccionado === proceso && proceso.decisionCliente !== 'RECOTIZAR')
      this.motivo = 'Reenvío de cotización con nueva revisión comercial.';
  }

  prepararPago(proceso: ProcesoInterno): void {
    if (this.finalizadas || proceso.pagado) return;
    this.pagoSeleccionado = proceso;
    this.pago = {
      pagado: true,
      fecha: proceso.fechaPago ?? new Date().toISOString().slice(0, 10),
      referencia: proceso.referenciaPago ?? '',
      observacion: proceso.observacionPago ?? '',
    };
    this.error = '';
    this.aviso = '';
  }

  registrarPago(): void {
    const proceso = this.pagoSeleccionado;
    if (!proceso || !this.pago.fecha) { this.error = 'Indica la fecha del registro.'; return; }
    const clave = this.clavesPago.get(proceso.solicitudId) ?? crypto.randomUUID();
    this.clavesPago.set(proceso.solicitudId, clave);
    this.accionandoId = proceso.solicitudId;
    this.api.registrarPago(proceso.numeroOrden, {
      pagado: this.pago.pagado,
      fecha: this.pago.fecha,
      referencia: this.pago.referencia.trim() || undefined,
      observacion: this.pago.observacion.trim() || undefined,
    }, clave).subscribe({
      next: () => {
        this.clavesPago.delete(proceso.solicitudId);
        this.accionandoId = undefined;
        this.pagoSeleccionado = undefined;
        this.aviso = this.pago.pagado
          ? `Pago de ${proceso.numeroOrden} registrado. La cotización está en Finalizadas / Historial.`
          : `Registro de pago de ${proceso.numeroOrden} actualizado.`;
        this.conteosBandejas.actualizar();
        this.buscar(1);
      },
      error: (error) => {
        this.accionandoId = undefined;
        this.error = error.status === 409 ? 'El proceso debe tener una cotización aprobada.' : 'No se pudo registrar la confirmación de pago.';
        this.cdr.markForCheck();
      },
    });
  }

  get puedeRegistrarPago(): boolean { return this.auth.tienePermiso('PAGO_REGISTRAR'); }
  get puedeVerPdf(): boolean { return this.auth.tienePermiso('COTIZACION_EMITIR'); }

  verPdfFinal(proceso: ProcesoInterno): void {
    if (!this.finalizadas || !this.puedeVerPdf || (!proceso.documentoId && !proceso.preciosPendientes) || !proceso.cotizacionId || this.cargandoPdf) return;
    this.cerrarPdf();
    this.pdfSeleccionado = proceso;
    this.cargandoPdf = true;
    this.error = '';
    const consulta = proceso.preciosPendientes && !proceso.documentoId
      ? this.cotizaciones.vistaPrevia(proceso.cotizacionId)
      : this.cotizaciones.descargarDocumento(proceso.cotizacionId);
    this.consultaPdf = consulta.pipe(
      timeout(20000), takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: blob => {
        this.urlPdf = URL.createObjectURL(blob);
        this.vistaPdf = this.sanitizer.bypassSecurityTrustResourceUrl(this.urlPdf);
        this.cargandoPdf = false;
        this.cdr.markForCheck();
      },
      error: error => {
        this.cerrarPdf();
        this.error = error.status === 409 ? 'El PDF conservado no superó la verificación de integridad.'
          : 'No está disponible el PDF emitido conservado. No se generó un documento nuevo.';
        this.cdr.markForCheck();
      },
    });
  }

  cerrarPdf(): void {
    this.consultaPdf?.unsubscribe();
    if (this.urlPdf) URL.revokeObjectURL(this.urlPdf);
    this.urlPdf = undefined; this.vistaPdf = undefined;
    this.pdfSeleccionado = undefined; this.cargandoPdf = false;
  }

  etiquetaSeguimiento(estado: string): string {
    const etiquetas: Record<string, string> = {
      EN_ESPERA_RESPUESTA: 'En espera de respuesta',
      CORRECCION_SOLICITADA: 'Corrección solicitada',
      EN_ESPERA_PAGO: 'Aprobada · pendiente de pago',
      PAGADO: 'Pagada',
      RECHAZADO: 'Rechazada / dada de baja',
    };
    return etiquetas[estado] ?? estado.replaceAll('_', ' ').toLowerCase().replace(/^./, (x) => x.toUpperCase());
  }

  etiquetaDecision(decision?: string): string {
    if (!decision) return 'Sin respuesta';
    return decision === 'APROBAR' ? 'Aprobada' : decision === 'RECOTIZAR' ? 'Solicitó cambios' : 'Rechazada';
  }

  get hayAnterior(): boolean { return this.page > 1; }
  get haySiguiente(): boolean { return this.page * this.pageSize < this.total; }
}
