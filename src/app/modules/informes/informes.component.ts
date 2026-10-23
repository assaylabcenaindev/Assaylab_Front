import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { InformeBandeja, InformesService } from '../../core/services/informes.service';

@Component({
  selector: 'app-informes',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './informes.component.html',
  styleUrl: './informes.component.css',
})
export class InformesComponent implements OnInit {
  private readonly api = inject(InformesService);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly auth = inject(AuthService);

  informes: InformeBandeja[] = [];
  cargando = true;
  procesandoId?: string;
  error = '';
  aviso = '';

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.api.listar().subscribe({
      next: (informes) => { this.informes = informes; this.cargando = false; this.cdr.markForCheck(); },
      error: () => { this.cargando = false; this.error = 'No se pudieron consultar los informes.'; this.cdr.markForCheck(); },
    });
  }

  previsualizar(informe: InformeBandeja): void {
    if (this.procesandoId) return;
    this.procesandoId = informe.ordenTrabajoId;
    this.error = '';
    this.api.vistaPrevia(informe.ordenTrabajoId).subscribe({
      next: (archivo) => { this.abrir(archivo); this.procesandoId = undefined; this.cdr.markForCheck(); },
      error: () => { this.procesandoId = undefined; this.error = 'No se pudo generar la vista previa. Verifica que todos los resultados estén completos.'; this.cdr.markForCheck(); },
    });
  }

  emitir(informe: InformeBandeja): void {
    if (this.procesandoId || informe.documentoId || !confirm(`¿Emitir el informe final de ${informe.numeroOrden}? Después será inmutable.`)) return;
    this.procesandoId = informe.ordenTrabajoId;
    this.error = '';
    this.api.emitir(informe.ordenTrabajoId).subscribe({
      next: () => { this.procesandoId = undefined; this.aviso = `Informe ${informe.numeroOrden} emitido correctamente.`; this.cargar(); },
      error: () => { this.procesandoId = undefined; this.error = 'No se pudo emitir el informe.'; this.cdr.markForCheck(); },
    });
  }

  descargar(informe: InformeBandeja): void {
    if (this.procesandoId || !informe.documentoId) return;
    this.procesandoId = informe.ordenTrabajoId;
    this.api.descargar(informe.ordenTrabajoId).subscribe({
      next: (archivo) => { this.descargarArchivo(archivo, `informe-resultados-${informe.numeroOrden}.pdf`); this.procesandoId = undefined; this.cdr.markForCheck(); },
      error: () => { this.procesandoId = undefined; this.error = 'No se pudo descargar el informe.'; this.cdr.markForCheck(); },
    });
  }

  private abrir(archivo: Blob): void {
    const url = URL.createObjectURL(archivo);
    window.open(url, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  private descargarArchivo(archivo: Blob, nombre: string): void {
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    URL.revokeObjectURL(url);
  }
}
