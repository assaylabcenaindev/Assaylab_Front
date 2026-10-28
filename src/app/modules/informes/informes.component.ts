import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { AuthService } from '../../core/services/auth.service';
import {
  ClienteHistoricoOpcion, ComplementosInforme, DatosHistoricos, EstadoInforme, FirmaUsuario, InformeBandeja,
  InformeHistoricoResumen, InformesService, RevisionHistoricaResumen,
} from '../../core/services/informes.service';

@Component({
  selector: 'app-informes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './informes.component.html',
  styleUrl: './informes.component.css',
})
export class InformesComponent implements OnInit, OnDestroy {
  private readonly api = inject(InformesService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly sanitizer = inject(DomSanitizer);
  private urlPdf?: string;
  private archivoPdf?: Blob;
  readonly auth = inject(AuthService);
  vistaPdf?: SafeResourceUrl;
  nombrePdf = 'informe.pdf';

  informes: InformeBandeja[] = [];
  historicos: InformeHistoricoResumen[] = [];
  clientesHistoricos: ClienteHistoricoOpcion[] = [];
  cargandoHistoricos = true;
  errorHistoricos = '';
  nombreClienteHistorico = '';
  correoPortalHistorico = '';
  clienteHistoricoId = '';
  numeroHistorico = '';
  fechaHistorica = '';
  muestraHistorica = '';
  archivoHistorico?: File;
  guardandoHistorico = false;
  editandoHistorico?: InformeHistoricoResumen;
  soloLecturaHistorico = false;
  datosHistoricos: DatosHistoricos = { observaciones: '', resultados: [] };
  revisionesHistoricas: RevisionHistoricaResumen[] = [];
  transcripcionVerificada = false;
  motivoTranscripcion = '';
  firmaActiva?: FirmaUsuario;
  archivoFirma?: File;
  cargando = true;
  procesandoId?: string;
  panelAccion?: { informeId: string; tipo: 'correccion' | 'anulacion' };
  editandoInformeId?: string;
  complementos: ComplementosInforme = this.complementosVacios();
  motivo = '';
  error = '';
  aviso = '';

  ngOnInit(): void {
    this.cargar();
    if (this.auth.tienePermiso('DOCUMENTOS_REFERENCIA_GESTIONAR')) this.cargarClientesHistoricos();
    if (this.auth.tienePermiso('INFORME_FIRMAR')) this.cargarFirma();
  }

  ngOnDestroy(): void { this.liberarVistaPdf(); }

  @HostListener('document:keydown.escape')
  cerrarVistaPdf(): void {
    this.liberarVistaPdf();
    this.cdr.markForCheck();
  }

  descargarVistaPdf(): void {
    if (this.archivoPdf) this.descargarArchivo(this.archivoPdf, this.nombrePdf);
  }

  private liberarVistaPdf(): void {
    this.vistaPdf = undefined;
    this.archivoPdf = undefined;
    if (this.urlPdf) URL.revokeObjectURL(this.urlPdf);
    this.urlPdf = undefined;
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.api.listar().subscribe({
      next: (informes) => { this.informes = informes; this.cargando = false; this.cdr.markForCheck(); },
      error: () => { this.cargando = false; this.error = 'No se pudieron consultar los informes.'; this.cdr.markForCheck(); },
    });
    this.cargarHistoricos();
  }

  private cargarHistoricos(): void {
    this.cargandoHistoricos = true;
    this.errorHistoricos = '';
    this.api.listarHistoricos().subscribe({
      next: (items) => { this.historicos = items; this.cargandoHistoricos = false; this.cdr.markForCheck(); },
      error: () => { this.cargandoHistoricos = false; this.errorHistoricos = 'No se pudo consultar el historial de informes.'; this.cdr.markForCheck(); },
    });
  }

  private cargarClientesHistoricos(): void {
    this.api.listarClientesHistoricos().subscribe({
      next: (clientes) => { this.clientesHistoricos = clientes; this.cdr.markForCheck(); },
      error: () => { this.errorHistoricos = 'No se pudieron consultar los clientes históricos.'; this.cdr.markForCheck(); },
    });
  }

  descargarHistorico(informe: InformeHistoricoResumen): void {
    if (this.procesandoId) return;
    this.procesandoId = informe.id;
    this.api.descargarHistorico(informe.id).subscribe({
      next: (archivo) => {
        this.abrir(archivo, `informe-original-${informe.numeroOriginal}.pdf`);
        this.procesandoId = undefined;
        this.cdr.markForCheck();
      },
      error: () => this.fallar('No se pudo abrir el PDF original.'),
    });
  }

  verHistorico(informe: InformeHistoricoResumen): void {
    this.abrirHistorico(informe, true);
  }

  editarHistorico(informe: InformeHistoricoResumen): void {
    if (!this.auth.tienePermiso('DOCUMENTOS_REFERENCIA_GESTIONAR')) return;
    this.abrirHistorico(informe, false);
  }

  private abrirHistorico(informe: InformeHistoricoResumen, soloLectura: boolean): void {
    if (this.guardandoHistorico) return;
    this.errorHistoricos = '';
    this.api.obtenerHistorico(informe.id).subscribe({
      next: (detalle) => {
        let datos: Partial<DatosHistoricos> = {};
        try { datos = JSON.parse(detalle.datosTranscritosJson) as Partial<DatosHistoricos>; }
        catch { this.errorHistoricos = 'La transcripción guardada no se pudo interpretar. Consulta el PDF original.'; }
        this.datosHistoricos = {
          observaciones: typeof datos.observaciones === 'string' ? datos.observaciones : '',
          resultados: Array.isArray(datos.resultados) ? datos.resultados : [],
        };
        this.editandoHistorico = informe;
        this.soloLecturaHistorico = soloLectura;
        this.transcripcionVerificada = detalle.datosVerificados;
        this.motivoTranscripcion = '';
        this.api.listarRevisionesHistoricas(informe.id).subscribe({
          next: (revisiones) => { this.revisionesHistoricas = revisiones; this.cdr.markForCheck(); },
          error: () => { this.revisionesHistoricas = []; this.cdr.markForCheck(); },
        });
        this.cdr.markForCheck();
      },
      error: () => { this.errorHistoricos = 'No se pudo abrir la transcripción del informe.'; this.cdr.markForCheck(); },
    });
  }

  agregarResultadoHistorico(): void {
    this.datosHistoricos.resultados.push({ parametro: '', valor: '', unidad: '', metodo: '', referencia: '' });
    this.marcarTranscripcionPendiente();
  }

  quitarResultadoHistorico(indice: number): void {
    this.datosHistoricos.resultados.splice(indice, 1);
    this.marcarTranscripcionPendiente();
  }

  marcarTranscripcionPendiente(): void { this.transcripcionVerificada = false; }

  guardarTranscripcionHistorica(): void {
    const informe = this.editandoHistorico;
    if (!informe || this.soloLecturaHistorico || !this.auth.tienePermiso('DOCUMENTOS_REFERENCIA_GESTIONAR')
      || this.motivoTranscripcion.trim().length < 5 || this.guardandoHistorico) return;
    if (this.transcripcionVerificada && !this.datosHistoricos.resultados.length) {
      this.errorHistoricos = 'Agrega al menos un resultado antes de confirmar los datos.';
      return;
    }
    this.guardandoHistorico = true;
    this.errorHistoricos = '';
    this.api.guardarTranscripcionHistorica(informe.id, this.datosHistoricos,
      this.transcripcionVerificada, this.motivoTranscripcion.trim()).subscribe({
      next: () => {
        this.guardandoHistorico = false;
        this.editandoHistorico = undefined;
        this.aviso = 'Transcripción guardada con historial de cambios. El PDF original no se modificó.';
        this.cargarHistoricos();
        this.cdr.markForCheck();
      },
      error: () => {
        this.guardandoHistorico = false;
        this.errorHistoricos = 'No se pudo guardar la transcripción. Revisa los datos y vuelve a intentar.';
        this.cdr.markForCheck();
      },
    });
  }

  crearClienteHistorico(): void {
    if (!this.nombreClienteHistorico.trim() || this.guardandoHistorico) return;
    this.guardandoHistorico = true;
    this.errorHistoricos = '';
    this.api.crearClienteHistorico(this.nombreClienteHistorico.trim(), this.correoPortalHistorico.trim() || undefined)
      .subscribe({
        next: (cliente) => {
          this.clienteHistoricoId = cliente.id;
          this.nombreClienteHistorico = '';
          this.correoPortalHistorico = '';
          this.guardandoHistorico = false;
          this.aviso = cliente.portalAsociado
            ? 'Cliente registrado y vinculado a su cuenta de portal.'
            : 'Cliente registrado. Puedes importar su informe original.';
          this.cargarClientesHistoricos();
          this.cdr.markForCheck();
        },
        error: () => {
          this.guardandoHistorico = false;
          this.errorHistoricos = 'No se pudo registrar el cliente. Comprueba el nombre y la cuenta de portal.';
          this.cdr.markForCheck();
        },
      });
  }

  seleccionarPdfHistorico(evento: Event): void {
    this.archivoHistorico = (evento.target as HTMLInputElement).files?.[0];
  }

  importarHistorico(): void {
    if (!this.clienteHistoricoId || !this.numeroHistorico.trim() || !this.fechaHistorica
      || !this.muestraHistorica.trim() || !this.archivoHistorico || this.guardandoHistorico) return;
    this.guardandoHistorico = true;
    this.errorHistoricos = '';
    this.api.importarHistorico({
      clienteId: this.clienteHistoricoId,
      numeroOriginal: this.numeroHistorico.trim(),
      fechaEmisionOriginal: this.fechaHistorica,
      muestra: this.muestraHistorica.trim(),
      archivo: this.archivoHistorico,
    }).subscribe({
      next: () => {
        this.numeroHistorico = '';
        this.fechaHistorica = '';
        this.muestraHistorica = '';
        this.archivoHistorico = undefined;
        this.guardandoHistorico = false;
        this.aviso = 'El informe original se importó con verificación de integridad.';
        this.cargarHistoricos();
      },
      error: () => {
        this.guardandoHistorico = false;
        this.errorHistoricos = 'No se pudo importar el PDF. Verifica el cliente, los datos y que no exista ya en el historial.';
        this.cdr.markForCheck();
      },
    });
  }

  prepararVistaPrevia(informe: InformeBandeja): void {
    if (this.procesandoId) return;
    this.procesandoId = informe.ordenTrabajoId;
    this.error = '';
    const abrirInforme = (informeId: string) => this.api.vistaPrevia(informeId).subscribe({
      next: (archivo) => {
        this.abrir(archivo, `vista-previa-${informe.numeroOrden}.pdf`);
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

  editarComplementos(informe: InformeBandeja): void {
    if (!informe.informeId || this.procesandoId) return;
    this.iniciar(informe.informeId);
    this.api.obtenerDatos(informe.informeId).subscribe({
      next: ({ datos, snapshotSha256 }) => {
        const vacios = this.complementosVacios();
        this.complementos = Object.fromEntries(Object.keys(vacios).map(campo =>
          [campo, datos[campo as keyof ComplementosInforme] ?? vacios[campo as keyof ComplementosInforme]])) as unknown as ComplementosInforme;
        this.complementos.snapshotSha256 = snapshotSha256;
        this.complementos.organolepticos = Array.isArray(datos.organolepticos)
          ? datos.organolepticos.map(x => ({ ...x })) : [];
        this.editandoInformeId = informe.informeId;
        this.procesandoId = undefined;
        this.cdr.markForCheck();
      },
      error: () => this.fallar('No se pudieron abrir los datos del informe.'),
    });
  }

  agregarOrganoleptico(): void { this.complementos.organolepticos.push({ parametro: '', resultado: '' }); }
  quitarOrganoleptico(indice: number): void { this.complementos.organolepticos.splice(indice, 1); }

  guardarComplementos(): void {
    const id = this.editandoInformeId;
    if (!id || this.procesandoId) return;
    this.iniciar(id);
    this.api.guardarComplementos(id, this.complementos).subscribe({
      next: () => {
        this.editandoInformeId = undefined;
        this.completar('Datos complementarios guardados. La vista previa se actualizó y el cambio quedó en el historial.');
      },
      error: () => this.fallar('No se pudieron guardar los datos. Si el informe cambió, ciérralo y vuelve a abrirlo.'),
    });
  }

  private complementosVacios(): ComplementosInforme {
    return { snapshotSha256: '', fechaHoraTomaMuestra: '', lugarTomaMuestra: '', responsableToma: '',
      muestraTomadaPor: '', periodoEnsayo: '', temperaturaRecepcion: '', condicionRecepcion: '',
      contenidoEncontrado: '', organolepticos: [], equivalencias: '', notas: '', notaDescargo: '', comentarios: '' };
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

  private abrir(archivo: Blob, nombre: string): void {
    this.cerrarVistaPdf();
    this.urlPdf = URL.createObjectURL(archivo);
    this.archivoPdf = archivo;
    this.nombrePdf = nombre;
    // La URL blob se crea sólo con la respuesta PDF de la API autenticada.
    this.vistaPdf = this.sanitizer.bypassSecurityTrustResourceUrl(this.urlPdf);
    this.cdr.markForCheck();
  }

  private descargarArchivo(archivo: Blob, nombre: string): void {
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
