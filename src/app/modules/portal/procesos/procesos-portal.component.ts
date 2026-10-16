import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { PortalProcesoResumen } from '../../../core/models/portal.model';
import { PortalService } from '../../../core/services/portal.service';

@Component({
  selector: 'app-procesos-portal', standalone: true, imports: [CommonModule, RouterLink],
  templateUrl: './procesos-portal.component.html', styleUrl: './procesos-portal.component.css',
})
export class ProcesosPortalComponent implements OnInit {
  private readonly portal = inject(PortalService); private readonly cdr = inject(ChangeDetectorRef);
  procesos: PortalProcesoResumen[] = []; cargando = true; error = '';
  ngOnInit(): void { this.cargar(); }
  cargar(): void {
    this.cargando = true; this.error = '';
    this.portal.listarProcesos().pipe(finalize(() => { this.cargando = false; this.cdr.markForCheck(); }))
      .subscribe({ next: (x) => { this.procesos = x; this.cdr.markForCheck(); }, error: () => { this.error = 'No pudimos cargar tus procesos. Intenta nuevamente.'; this.cdr.markForCheck(); } });
  }
  estado(valor: string): string { return valor.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').toLowerCase().replace(/^./, (x) => x.toUpperCase()); }
}
