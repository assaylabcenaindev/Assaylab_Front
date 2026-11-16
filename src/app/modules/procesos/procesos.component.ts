import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, timeout } from 'rxjs';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CotizacionesService } from '../../core/services/cotizaciones.service';
import { AuthService } from '../../core/services/auth.service';
import { ProcesoInterno, ProcesosService } from '../../core/services/procesos.service';

@Component({
  selector: 'app-procesos',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './procesos.component.html',
  styleUrl: './procesos.component.css',
})
export class ProcesosComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ProcesosService);
  private readonly cotizaciones = inject(CotizacionesService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly auth = inject(AuthService);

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
  private clavesReenvio = new Map<string, string>();
  private clavesVersion = new Map<string, string>();
  private clavesPago = new Map<string, string>();

  ngOnInit(): void { this.buscar(); }

  buscar(page = 1): void {
    this.consulta?.unsubscribe();
    this.cargando = true;
    this.error = '';
    const filtros = this.filtros.getRawValue();
    this.consulta = this.api.listar({ ...filtros, page, pageSize: this.pageSize }).pipe(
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
        this.error = 'No se pudieron consultar las cotizaciones en seguimiento.';
        this.cdr.markForCheck();
      },
    });
  }

  limpiar(): void { this.filtros.reset(); this.buscar(1); }

  abrirCotizacion(proceso: ProcesoInterno): void {
    this.router.navigate(['/cotizacion'], { queryParams: { numeroOrden: proceso.numeroOrden } });
  }

  prepararVersion(proceso: ProcesoInterno): void {
    if (!proceso.cotizacionId || !proceso.version || proceso.estadoCotizacion?.toLowerCase() !== 'emitida') return;
    this.seleccionado = proceso;
    this.motivo = '';
    this.aviso = '';
    this.error = '';
  }

  crearVersion(): void {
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
        this.buscar(this.page);
      },
      error: (error) => {
        this.accionandoId = undefined;
        this.error = error.status === 409 ? 'El proceso ya tiene un borrador o su estado cambió.' : 'No se pudo crear la nueva versión.';
        this.cdr.markForCheck();
      },
    });
  }

  reenviar(proceso: ProcesoInterno): void {
    if (!proceso.cotizacionId || proceso.estadoCotizacion?.toLowerCase() !== 'emitida') return;
    const clave = this.clavesReenvio.get(proceso.cotizacionId) ?? crypto.randomUUID();
    this.clavesReenvio.set(proceso.cotizacionId, clave);
    this.accionandoId = proceso.cotizacionId;
    this.error = '';
    this.aviso = '';
    this.api.reenviar(proceso.cotizacionId, clave).subscribe({
      next: () => {
        this.clavesReenvio.delete(proceso.cotizacionId!);
        this.accionandoId = undefined;
        this.aviso = `Reenvío de ${proceso.numeroOrden} encolado correctamente.`;
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.accionandoId = undefined;
        this.error = error.status === 409 ? 'La cotización ya no está vigente para reenviarse.' : 'No se pudo encolar el reenvío.';
        this.cdr.markForCheck();
      },
    });
  }

  prepararPago(proceso: ProcesoInterno): void {
    this.pagoSeleccionado = proceso;
    this.pago = {
      pagado: proceso.pagado ?? true,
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
        this.aviso = `Pago de ${proceso.numeroOrden} registrado correctamente.`;
        this.buscar(this.page);
      },
      error: (error) => {
        this.accionandoId = undefined;
        this.error = error.status === 409 ? 'El proceso debe tener una cotización aprobada.' : 'No se pudo registrar la confirmación de pago.';
        this.cdr.markForCheck();
      },
    });
  }

  get puedeRegistrarPago(): boolean { return this.auth.tienePermiso('PAGO_REGISTRAR'); }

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
