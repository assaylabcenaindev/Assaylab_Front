import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { VerificacionInformePublica } from '../../../core/models/portal.model';
import { PortalService } from '../../../core/services/portal.service';
import { FechaAppPipe } from '../../../shared/fecha-app.pipe';

@Component({
  selector: 'app-verificar-informe', standalone: true, imports: [CommonModule, RouterLink, FechaAppPipe],
  templateUrl: './verificar-informe.component.html', styleUrl: './verificar-informe.component.css',
})
export class VerificarInformeComponent implements OnInit {
  private readonly api = inject(PortalService); private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly token = inject(ActivatedRoute).snapshot.paramMap.get('token') ?? '';
  readonly vistaPrevia = this.token === 'vista-previa';
  informe?: VerificacionInformePublica; cargando = true; error = ''; comparando = false;
  coincidencia?: boolean; nombreArchivo = ''; errorArchivo = '';
  private comparacion = 0;
  ngOnInit(): void {
    if (this.vistaPrevia) this.cargando = false;
    else this.cargar();
  }
  cargar(): void {
    this.cargando = true; this.error = ''; this.informe = undefined; this.coincidencia = undefined; ++this.comparacion; this.comparando = false;
    this.api.verificarInforme(this.token).pipe(timeout(25000), takeUntilDestroyed(this.destroyRef), finalize(() => { this.cargando = false; this.cdr.markForCheck(); })).subscribe({
      next: (informe) => { this.informe = informe; this.cdr.markForCheck(); },
      error: (error) => { this.error = error.status === 404 ? 'No encontramos un informe final para este código. Verifica el enlace.' : 'No pudimos consultar la verificación. Intenta nuevamente.'; this.cdr.markForCheck(); },
    });
  }
  async comparar(archivo?: File): Promise<void> {
    const revision = ++this.comparacion;
    this.coincidencia = undefined; this.errorArchivo = ''; this.comparando = false; this.nombreArchivo = archivo?.name ?? '';
    if (!archivo || !this.informe) return;
    if (archivo.size > 30 * 1024 * 1024) { this.errorArchivo = 'Selecciona un PDF de hasta 30 MB.'; return; }
    this.comparando = true;
    try {
      const bytes = await archivo.arrayBuffer();
      const hash = await crypto.subtle.digest('SHA-256', bytes);
      const calculado = Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join('');
      if (revision === this.comparacion && !this.destroyRef.destroyed) this.coincidencia = calculado === this.informe.sha256.toLowerCase();
    } catch { if (revision === this.comparacion) this.errorArchivo = 'No pudimos comparar el archivo en este navegador.'; }
    finally { if (revision === this.comparacion) { this.comparando = false; this.cdr.markForCheck(); } }
  }
}
