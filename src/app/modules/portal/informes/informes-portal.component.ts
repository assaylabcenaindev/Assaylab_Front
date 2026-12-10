import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize, Subscription, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PortalInformeHistorico, PortalInformeResumen } from '../../../core/models/portal.model';
import { PortalService } from '../../../core/services/portal.service';
import { FechaAppPipe } from '../../../shared/fecha-app.pipe';

@Component({
  selector: 'app-informes-portal', standalone: true, imports: [CommonModule, RouterLink, FechaAppPipe],
  templateUrl: './informes-portal.component.html', styleUrl: './informes-portal.component.css',
})
export class InformesPortalComponent implements OnInit {
  private readonly portal = inject(PortalService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private lectura?: Subscription;
  private lecturaHistorica?: Subscription;
  pagina = 1;
  paginaHistorica = 1;
  haySiguiente = false;
  haySiguienteHistorica = false;
  informes: PortalInformeResumen[] = [];
  historicos: PortalInformeHistorico[] = [];
  cargandoHistoricos = true;
  errorHistoricos = '';
  cargando = true;
  descargandoId?: string;
  error = '';

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargarEmitidos(this.pagina);
    this.cargarHistoricos(this.paginaHistorica);
  }

  cargarEmitidos(pagina: number): void {
    this.lectura?.unsubscribe();
    this.cargando = true; this.error = '';
    this.lectura = this.portal.paginaInformes(pagina).pipe(timeout(15000), takeUntilDestroyed(this.destroyRef), finalize(() => { this.cargando = false; this.cdr.markForCheck(); }))
      .subscribe({
        next: (respuesta) => { this.informes = respuesta.items; this.pagina = respuesta.pagina; this.haySiguiente = respuesta.haySiguiente; this.cdr.markForCheck(); },
        error: () => { this.error = 'No pudimos cargar tus informes. Intenta nuevamente.'; this.cdr.markForCheck(); },
      });
  }

  cargarHistoricos(pagina: number): void {
    this.lecturaHistorica?.unsubscribe();
    this.cargandoHistoricos = true; this.errorHistoricos = '';
    this.lecturaHistorica = this.portal.paginaHistoricos(pagina).pipe(timeout(15000), takeUntilDestroyed(this.destroyRef), finalize(() => { this.cargandoHistoricos = false; this.cdr.markForCheck(); }))
      .subscribe({
        next: (respuesta) => { this.historicos = respuesta.items; this.paginaHistorica = respuesta.pagina; this.haySiguienteHistorica = respuesta.haySiguiente; this.cdr.markForCheck(); },
        error: () => { this.errorHistoricos = 'No pudimos cargar los informes históricos.'; this.cdr.markForCheck(); },
      });
  }

  descargarHistorico(informe: PortalInformeHistorico): void {
    if (this.descargandoId) return;
    this.descargandoId = informe.id;
    this.portal.descargarInformeHistorico(informe.id)
      .pipe(finalize(() => { this.descargandoId = undefined; this.cdr.markForCheck(); }))
      .subscribe({
        next: (archivo) => this.descargarArchivo(archivo, `informe-historico-${informe.numeroOriginal}.pdf`),
        error: () => { this.errorHistoricos = 'No pudimos descargar el PDF original.'; this.cdr.markForCheck(); },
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
