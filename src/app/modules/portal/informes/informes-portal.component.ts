import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { PortalInformeResumen } from '../../../core/models/portal.model';
import { PortalService } from '../../../core/services/portal.service';

@Component({
  selector: 'app-informes-portal', standalone: true, imports: [CommonModule],
  templateUrl: './informes-portal.component.html', styleUrl: './informes-portal.component.css',
})
export class InformesPortalComponent implements OnInit {
  private readonly portal = inject(PortalService);
  private readonly cdr = inject(ChangeDetectorRef);
  informes: PortalInformeResumen[] = [];
  cargando = true;
  descargandoId?: string;
  error = '';

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando = true; this.error = '';
    this.portal.listarInformes().pipe(finalize(() => { this.cargando = false; this.cdr.markForCheck(); }))
      .subscribe({
        next: (informes) => { this.informes = informes; this.cdr.markForCheck(); },
        error: () => { this.error = 'No pudimos cargar tus informes. Intenta nuevamente.'; this.cdr.markForCheck(); },
      });
  }

  descargar(informe: PortalInformeResumen): void {
    if (this.descargandoId || !informe.documentoDisponible) return;
    this.descargandoId = informe.id; this.error = '';
    this.portal.descargarInforme(informe.id).pipe(finalize(() => { this.descargandoId = undefined; this.cdr.markForCheck(); }))
      .subscribe({
        next: (archivo) => this.descargarArchivo(archivo, `informe-${informe.numeroOrden}-v${informe.numeroVersion}.pdf`),
        error: () => { this.error = 'No pudimos descargar el informe.'; this.cdr.markForCheck(); },
      });
  }

  private descargarArchivo(archivo: Blob, nombre: string): void {
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement('a'); enlace.href = url; enlace.download = nombre; enlace.click();
    URL.revokeObjectURL(url);
  }
}
