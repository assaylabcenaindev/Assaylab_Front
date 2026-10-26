import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import {
  EstadoInforme, FirmaUsuario, InformeBandeja, InformesService,
} from '../../core/services/informes.service';

@Component({
  selector: 'app-informes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './informes.component.html',
  styleUrl: './informes.component.css',
})
export class InformesComponent implements OnInit {
  private readonly api = inject(InformesService);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly auth = inject(AuthService);

  informes: InformeBandeja[] = [];
  firmaActiva?: FirmaUsuario;
  archivoFirma?: File;
  cargando = true;
  procesandoId?: string;
  panelAccion?: { informeId: string; tipo: 'correccion' | 'anulacion' };
  motivo = '';
  error = '';
  aviso = '';

  ngOnInit(): void {
    this.cargar();
    if (this.auth.tienePermiso('INFORME_FIRMAR')) this.cargarFirma();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.api.listar().subscribe({
      next: (informes) => { this.informes = informes; this.cargando = false; this.cdr.markForCheck(); },
      error: () => { this.cargando = false; this.error = 'No se pudieron consultar los informes.'; this.cdr.markForCheck(); },
    });
  }

  prepararVistaPrevia(informe: InformeBandeja): void {
    if (this.procesandoId) return;
    this.procesandoId = informe.ordenTrabajoId;
    this.error = '';
    const abrirInforme = (informeId: string) => this.api.vistaPrevia(informeId).subscribe({
      next: (archivo) => {
        this.abrir(archivo);
        this.procesandoId = undefined;
        this.cargar();
      },
      error: () => this.fallar('No se pudo abrir la vista previa del informe.'),
    });
    if (informe.informeId && informe.estado !== 'CorreccionSolicitada' && informe.estado !== 'Anulado') {
      abrirInforme(informe.informeId);
      return;
    }
    this.api.crearVistaPrevia(informe.ordenTrabajoId).subscribe({
      next: (respuesta) => abrirInforme(respuesta.id),
      error: () => this.fallar('No se pudo preparar la vista previa. Verifica que todos los resultados estén completos.'),
    });
  }

  enviarVistaPrevia(informe: InformeBandeja): void {
    if (!informe.informeId || this.procesandoId) return;
    this.iniciar(informe.informeId);
    this.api.enviarVistaPrevia(informe.informeId).subscribe({
      next: () => this.completar(`La vista previa de ${informe.numeroOrden} quedó preparada para envío.`),
      error: () => this.fallar('No se pudo preparar el correo de vista previa. Verifica que el cliente tenga un correo registrado.'),
    });
  }

  autorizar(informe: InformeBandeja): void {
    if (!informe.informeId || !this.firmaActiva || this.procesandoId) return;
    this.iniciar(informe.informeId);
    this.api.autorizar(informe.informeId, this.firmaActiva.id).subscribe({
      next: () => this.completar(`Informe ${informe.numeroOrden} autorizado para emisión.`),
      error: () => this.fallar('No se pudo autorizar el informe con la firma activa.'),
    });
  }

  emitir(informe: InformeBandeja): void {
    if (!informe.informeId || this.procesandoId) return;
    this.iniciar(informe.informeId);
    this.api.emitir(informe.informeId, crypto.randomUUID()).subscribe({
      next: () => this.completar(`Informe final ${informe.numeroOrden} emitido y protegido correctamente.`),
      error: () => this.fallar('No se pudo emitir el informe final.'),
    });
  }

  descargar(informe: InformeBandeja): void {
    if (this.procesandoId || !informe.informeId || !informe.documentoFinalId) return;
    this.iniciar(informe.informeId);
    this.api.descargar(informe.informeId).subscribe({
      next: (archivo) => { this.descargarArchivo(archivo, `informe-resultados-${informe.numeroOrden}.pdf`); this.procesandoId = undefined; this.cdr.markForCheck(); },
      error: () => this.fallar('No se pudo descargar el informe.'),
    });
  }

  abrirPanel(informe: InformeBandeja, tipo: 'correccion' | 'anulacion'): void {
    if (!informe.informeId) return;
    this.panelAccion = { informeId: informe.informeId, tipo };
    this.motivo = '';
  }

  cancelarPanel(): void { this.panelAccion = undefined; this.motivo = ''; }

  confirmarAccion(informe: InformeBandeja): void {
    if (!informe.informeId || !this.panelAccion || this.motivo.trim().length < 5) return;
    this.iniciar(informe.informeId);
    const solicitud = this.panelAccion.tipo === 'correccion'
      ? this.api.solicitarCorreccion(informe.informeId, this.motivo.trim())
      : this.api.anular(informe.informeId, this.motivo.trim());
    const mensaje = this.panelAccion.tipo === 'correccion'
      ? `Se solicitó la corrección de ${informe.numeroOrden}. La versión revisada conservará el historial.`
      : `El informe ${informe.numeroOrden} quedó anulado. El PDF emitido se conserva para auditoría.`;
    solicitud.subscribe({
      next: () => { this.cancelarPanel(); this.completar(mensaje); },
      error: () => this.fallar('No se pudo registrar la acción solicitada.'),
    });
  }

  seleccionarFirma(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.archivoFirma = input.files?.[0];
  }

  guardarFirma(): void {
    if (!this.archivoFirma || this.procesandoId) return;
    this.iniciar('firma');
    this.api.registrarFirma(this.archivoFirma).subscribe({
      next: (firma) => {
        this.firmaActiva = firma;
        this.archivoFirma = undefined;
        this.procesandoId = undefined;
        this.aviso = 'Firma institucional actualizada. La anterior quedó desactivada.';
        this.cdr.markForCheck();
      },
      error: () => this.fallar('No se pudo guardar la firma. Usa una imagen PNG o JPEG de hasta 2 MB.'),
    });
  }

  etiquetaEstado(estado?: EstadoInforme): string {
    return ({
      EnRevision: 'En revisión', CorreccionSolicitada: 'Corrección solicitada',
      Autorizado: 'Autorizado', Emitido: 'Emitido', Anulado: 'Anulado',
    } as Record<EstadoInforme, string>)[estado || 'EnRevision'];
  }

  private cargarFirma(): void {
    this.api.obtenerFirmaActiva().subscribe({
      next: (firma) => { this.firmaActiva = firma; this.cdr.markForCheck(); },
      error: () => { this.firmaActiva = undefined; this.cdr.markForCheck(); },
    });
  }

  private iniciar(id: string): void { this.procesandoId = id; this.error = ''; this.aviso = ''; }
  private completar(mensaje: string): void {
    this.procesandoId = undefined;
    this.aviso = mensaje;
    this.cargar();
  }
  private fallar(mensaje: string): void {
    this.procesandoId = undefined;
    this.error = mensaje;
    this.cdr.markForCheck();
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
