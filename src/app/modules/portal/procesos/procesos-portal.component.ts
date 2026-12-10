import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { debounceTime, finalize, interval, Subject, Subscription, timeout } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SeguimientoProcesoComponent } from '../../../shared/components/seguimiento-proceso/seguimiento-proceso.component';
import { PortalProcesoResumen } from '../../../core/models/portal.model';
import { PortalService } from '../../../core/services/portal.service';
import { FechaAppPipe } from '../../../shared/fecha-app.pipe';

@Component({
  selector: 'app-procesos-portal', standalone: true, imports: [CommonModule, RouterLink, FormsModule, SeguimientoProcesoComponent, FechaAppPipe],
  templateUrl: './procesos-portal.component.html', styleUrl: './procesos-portal.component.css',
})
export class ProcesosPortalComponent implements OnInit {
  private readonly portal = inject(PortalService); private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private peticion?: Subscription;
  private readonly cambios = new Subject<void>();
  total = 0;
  procesos: PortalProcesoResumen[] = []; cargando = true; actualizando = false; error = '';
  buscar = ''; filtroEstado = 'todos'; pagina = 1; readonly tamano = 20;
  consultadoEn?: Date;
  ngOnInit(): void {
    this.cargar();
    this.cambios.pipe(debounceTime(250), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.cargar(false, 1));
    interval(20000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (!this.cargando && !this.actualizando) this.cargar(true);
    });
  }
  get pendientes(): number { return this.procesos.filter(x => x.seguimiento?.requiereAccionCliente).length; }
  get finalizados(): number { return this.procesos.filter(x => x.seguimiento?.finalizado).length; }
  get paginas(): number { return Math.max(1, Math.ceil(this.total / this.tamano)); }
  get visibles(): PortalProcesoResumen[] { return this.procesos; }
  filtrar(): void { this.cambios.next(); }
  cambiarPagina(pagina: number): void {
    if (pagina >= 1 && pagina <= this.paginas) this.cargar(false, pagina);
  }

  cargar(silencioso = false, pagina = this.pagina): void {
    this.peticion?.unsubscribe();
    this.cargando = !silencioso && !this.procesos.length; this.actualizando = true; this.error = '';
    this.peticion = this.portal.paginaProcesos(pagina, this.buscar, this.filtroEstado).pipe(timeout(25000), takeUntilDestroyed(this.destroyRef), finalize(() => {
      this.cargando = false; this.actualizando = false; this.cdr.markForCheck();
    })).subscribe({
      next: (x) => { this.procesos = x.items; this.total = x.total; this.pagina = x.pagina; this.consultadoEn = new Date(); this.cdr.markForCheck(); },
      error: () => { this.error = this.procesos.length ? 'No pudimos actualizar el avance. Mostramos la última información consultada.' : 'No pudimos cargar tus procesos. Intenta nuevamente.'; this.cdr.markForCheck(); },
    });
  }
  etiquetaProceso(proceso: PortalProcesoResumen): string {
    const seguimiento = proceso.seguimiento;
    if (!seguimiento) return this.estado(proceso.estado);
    if (seguimiento.finalizado) return 'Informe final listo';
    if (seguimiento.etapaActual === 'Análisis' && seguimiento.analisis) return ({ PorEmpezar: 'Por empezar', EnPreparacion: 'En preparación', EnEjecucion: 'En ejecución', Completado: 'Análisis completados' } as Record<string, string>)[seguimiento.analisis.estado] ?? seguimiento.etapaActual;
    return seguimiento.etapaActual;
  }
  estado(valor: string): string { return valor.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').toLowerCase().replace(/^./, (x) => x.toUpperCase()); }
}
