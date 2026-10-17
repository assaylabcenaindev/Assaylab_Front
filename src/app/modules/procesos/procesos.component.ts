import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CotizacionesService } from '../../core/services/cotizaciones.service';
import { ProcesoInterno, ProcesosService } from '../../core/services/procesos.service';

@Component({
  selector: 'app-procesos',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './procesos.component.html',
  styleUrl: './procesos.component.css',
})
export class ProcesosComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ProcesosService);
  private readonly cotizaciones = inject(CotizacionesService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly filtros = this.fb.nonNullable.group({ nombre: [''], identificacion: [''], numeroOrden: [''] });
  items: ProcesoInterno[] = [];
  total = 0;
  page = 1;
  readonly pageSize = 20;
  cargando = false;
  accionandoId?: string;
  motivo = '';
  seleccionado?: ProcesoInterno;
  aviso = '';
  error = '';
  private clavesReenvio = new Map<string, string>();
  private clavesVersion = new Map<string, string>();

  ngOnInit(): void { this.buscar(); }

  buscar(page = 1): void {
    this.page = page;
    this.cargando = true;
    this.error = '';
    const filtros = this.filtros.getRawValue();
    this.api.listar({ ...filtros, page, pageSize: this.pageSize }).subscribe({
      next: (respuesta) => {
        this.items = respuesta.items;
        this.total = respuesta.total;
        this.page = respuesta.page;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false;
        this.error = 'No se pudieron consultar los procesos.';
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

  get hayAnterior(): boolean { return this.page > 1; }
  get haySiguiente(): boolean { return this.page * this.pageSize < this.total; }
}
