import { crearConteosBandejas } from '../../core/services/conteos-bandejas';
import { CommonModule } from '@angular/common';
import { CAMPOS_INFORME, EtiquetaInformeComponent } from '../../shared/etiqueta-informe.component';
import { OrganolepticosEditorComponent } from '../../shared/organolepticos-editor.component';
import { FechaDocumentalComponent } from '../../shared/fecha-documental.component';
import { TemperaturaRecepcionComponent } from '../../shared/temperatura-recepcion.component';
import { FechaAppPipe } from '../../shared/fecha-app.pipe';
import { PeriodoEnsayoComponent } from '../../shared/periodo-ensayo.component';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { ChangeDetectorRef, Component, DestroyRef, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin, of, Subscription, switchMap, timeout } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import {
  AnexoNutricional, AnexoNutricionalFila, ClienteHistoricoOpcion, ComplementosInforme, DatosDescriptivosInforme, DatosHistoricos, EstadoInforme, FirmaUsuario, InformeBandeja,
  InformeHistoricoResumen, InformesService, RevisionHistoricaResumen,
} from '../../core/services/informes.service';

type FormularioInforme = ComplementosInforme & { datosDescriptivos: DatosDescriptivosInforme };
type VistaInformes = 'pendientes' | 'credenciales' | 'finales';
type InformeFinalVista = {
  id: string;
  codigo: string;
  clienteNombre: string;
  clienteEmail: string;
  muestra: string;
  fecha?: string;
  origen: 'AssayLab' | 'Archivo histórico';
  informe?: InformeBandeja;
  historico?: InformeHistoricoResumen;
};

@Component({
  selector: 'app-informes',
  standalone: true,
    imports: [CommonModule, FormsModule, RouterLink, EtiquetaInformeComponent, OrganolepticosEditorComponent,
     FechaDocumentalComponent, PeriodoEnsayoComponent, TemperaturaRecepcionComponent,
     InputTextModule, TextareaModule, ButtonModule, FechaAppPipe],
  templateUrl: './informes.component.html',
  styleUrl: './informes.component.css',
})
export class InformesComponent implements OnInit, OnDestroy {
  readonly conteosBandejas = crearConteosBandejas('informes');
  private readonly destroyRef = inject(DestroyRef);
  private lecturaPendientes?: Subscription;
  private lecturaFinales?: Subscription;
  paginaPendientes = 1;
  hayMasPendientes = false;
  totalFinales = 0;
  private readonly api = inject(InformesService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly confirmacion = inject(ConfirmacionService);
  private urlPdf?: string;
  private archivoPdf?: Blob;
  readonly auth = inject(AuthService);
  vistaPdf?: SafeResourceUrl;
  nombrePdf = 'informe.pdf';
  vista: VistaInformes = 'pendientes';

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
  selloActivo?: FirmaUsuario;
  archivoFirma?: File;
  archivoSello?: File;
  firmaImagenUrl?: string;
  selloImagenUrl?: string;
  filtroCodigoFinal = '';
  filtroCorreoFinal = '';
  paginaFinales = 1;
  readonly tamanoPaginaFinales = 20;
  cargando = true;
  procesandoId?: string;
  panelAccion?: { informeId: string; tipo: 'correccion' | 'anulacion' };
  editandoInformeId?: string;
  aplicandoObservacion = false;
  origenActualizado = false;
  private abrirEditorTrasCargar?: string;
  readonly nutrientesAnexo = [
    { etiqueta: 'Grasa Total', unidad: 'g' },
    { etiqueta: 'Ácidos Grasos Saturados', unidad: 'g' },
    { etiqueta: 'Ácidos Grasos -trans', unidad: 'g' },
    { etiqueta: 'Ácidos Grasos Monoinsaturados', unidad: 'g' },
    { etiqueta: 'Ácidos Grasos Poliinsaturados', unidad: 'g' },
    { etiqueta: 'Colesterol', unidad: 'mg' },
    { etiqueta: 'Sodio', unidad: 'mg' },
    { etiqueta: 'Carbohidratos Totales', unidad: 'g' },
    { etiqueta: 'Fibra', unidad: 'g' },
    { etiqueta: 'Azucares', unidad: 'g' },
    { etiqueta: 'Proteina', unidad: 'g' },
  ];
  private readonly nutrientesPersonalizados = new WeakSet<AnexoNutricionalFila>();
  emision?: { informe: InformeBandeja; conFirmaYSello?: boolean; firmaId?: string; selloId?: string };
  firmasDisponibles: FirmaUsuario[] = [];
  sellosDisponibles: FirmaUsuario[] = [];
  imagenesCredenciales: Record<string, string> = {};
  cargandoCredenciales = false;
  private readonly clavesEmision = new Map<string, string>();
  complementos: FormularioInforme = this.complementosVacios();
  motivo = '';
  error = '';
  aviso = '';

  ngOnInit(): void {
    this.cargar();
    if (this.auth.tienePermiso('INFORME_FIRMAR')) {
      this.cargarFirma();
      this.cargarSello();
    }
  }

  ngOnDestroy(): void {
    this.liberarOpcionesCredenciales();
    this.liberarVistaPdf();
    this.liberarImagenesInstitucionales();
  }

  get informesPendientes(): InformeBandeja[] { return this.informes; }
  get informesMostrados(): InformeBandeja[] {
    return this.editandoInformeId ? this.informes.filter(i => i.informeId === this.editandoInformeId) : this.informes;
  }
  finalesPagina: InformeFinalVista[] = [];

  get totalPaginasFinales(): number {
    return Math.max(1, Math.ceil(this.totalFinales / this.tamanoPaginaFinales));
  }

  private complementosOriginales = '';
  private lecturaComplementos?: Subscription;

  get faltantesDatosFinales(): string[] {
    const d = this.complementos.datosDescriptivos;
    const c = this.complementos;
    return [
      [d.cliente, 'cliente'], [d.direccionCliente, 'direccionCliente'],
      [d.muestra, 'muestra'], [d.descripcion, 'descripcion'],
      [d.fechaRecepcion, 'fechaRecepcion'], [d.tipoEnvase, 'tipoEnvase'],
      [c.muestraTomadaPor, 'muestraTomadaPor'], [c.periodoEnsayo, 'periodoEnsayo'],
      [c.temperaturaRecepcion, 'temperaturaRecepcion'], [c.contenidoEncontrado, 'contenidoEncontrado'],
    ].filter(([valor]) => !valor?.trim()).map(([, campo]) => CAMPOS_INFORME[campo!].nombre);
  }

  async cerrarEditor(): Promise<boolean> {
    if (this.procesandoId) return false;
    if (this.editandoInformeId && JSON.stringify(this.complementos) !== this.complementosOriginales
      && !await this.confirmacion.confirmar({
        titulo: 'Cerrar datos del informe', mensaje: 'Hay cambios sin guardar.',
        textoConfirmar: 'Descartar cambios y cerrar',
      })) return false;
    this.editandoInformeId = undefined;
    this.cdr.markForCheck();
    return true;
  }

  async cambiarVista(vista: VistaInformes): Promise<void> {
    if (this.lecturaComplementos && !this.lecturaComplementos.closed) {
      this.lecturaComplementos.unsubscribe();
      this.procesandoId = undefined;
    }
    if (this.procesandoId) return;
    if (this.editandoInformeId && !await this.cerrarEditor()) return;
    this.vista = vista;
    this.cancelarPanel();
    this.editandoInformeId = undefined;
    this.emision = undefined;
    this.error = '';
    this.errorHistoricos = '';
    if (vista === 'finales') {
      this.lecturaPendientes?.unsubscribe();
      this.cargarHistoricos();
    } else if (vista === 'pendientes') {
      this.lecturaFinales?.unsubscribe();
      this.cargarPendientes(this.paginaPendientes);
    } else {
      this.lecturaPendientes?.unsubscribe();
      this.lecturaFinales?.unsubscribe();
    }
  }

  filtrarFinales(): void { this.cargarHistoricos(1); }

  limpiarFiltrosFinales(): void {
    this.filtroCodigoFinal = '';
    this.filtroCorreoFinal = '';
    this.cargarHistoricos(1);
  }

  cambiarPaginaFinales(pagina: number): void {
    this.cargarHistoricos(Math.min(Math.max(1, pagina), this.totalPaginasFinales));
  }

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
    this.conteosBandejas.actualizar();
    if (this.vista === 'finales') this.cargarHistoricos();
    else if (this.vista === 'pendientes') this.cargarPendientes(this.paginaPendientes);
  }

  cargarPendientes(pagina: number): void {
    this.lecturaPendientes?.unsubscribe();
    this.cargando = true;
    this.error = '';
    this.lecturaPendientes = this.api.listarPendientes(pagina).pipe(timeout(15000), takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.cargando = false; this.cdr.markForCheck(); })).subscribe({
      next: respuesta => {
        this.informes = respuesta.items;
        this.paginaPendientes = respuesta.pagina;
        this.hayMasPendientes = respuesta.haySiguiente;
        if (this.abrirEditorTrasCargar) {
          const objetivo = this.abrirEditorTrasCargar;
          this.abrirEditorTrasCargar = undefined;
          const reabierto = respuesta.items.find(x => x.ordenTrabajoId === objetivo);
          if (reabierto) queueMicrotask(() => {
            if (!this.destroyRef.destroyed && this.vista === 'pendientes') this.editarComplementos(reabierto);
          });
        }
        if (!respuesta.items.length && pagina > 1) queueMicrotask(() => {
          if (!this.destroyRef.destroyed && this.vista === 'pendientes' && this.paginaPendientes === pagina)
            this.cargarPendientes(pagina - 1);
        });
      },
      error: () => { this.error = 'No se pudieron consultar los informes.'; },
    });
  }

  private cargarHistoricos(pagina = this.paginaFinales): void {
    this.lecturaFinales?.unsubscribe();
    this.cargandoHistoricos = true;
    this.errorHistoricos = '';
    this.lecturaFinales = this.api.listarFinales(pagina, this.filtroCodigoFinal, this.filtroCorreoFinal)
      .pipe(timeout(15000), takeUntilDestroyed(this.destroyRef), finalize(() => {
        this.cargandoHistoricos = false;
        this.cdr.markForCheck();
      })).subscribe({
        next: respuesta => {
          this.totalFinales = respuesta.total;
          this.paginaFinales = respuesta.pagina;
          this.finalesPagina = respuesta.items.flatMap((fila): InformeFinalVista[] => {
            if (fila.informe) {
              const informe = fila.informe;
              return [{ id: informe.informeId ?? informe.ordenTrabajoId, codigo: informe.numeroOrden,
                clienteNombre: informe.clienteNombre, clienteEmail: informe.clienteEmail,
                muestra: `${informe.cantidadAnalisis} análisis`, fecha: informe.emitidoEn, origen: 'AssayLab', informe }];
            }
            if (!fila.historico) return [];
            const historico = fila.historico;
            return [{ id: historico.id, codigo: historico.numeroOriginal, clienteNombre: historico.clienteNombre,
              clienteEmail: historico.clienteEmail, muestra: historico.muestra, fecha: historico.fechaEmisionOriginal,
              origen: 'Archivo histórico', historico }];
          });
        },
        error: () => { this.errorHistoricos = 'No se pudo consultar el historial de informes.'; },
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
        this.abrir(archivo, `informe-historico-${informe.numeroOriginal}.pdf`);
        this.procesandoId = undefined;
        this.cdr.markForCheck();
      },
      error: () => this.fallar('No se pudo generar el PDF del informe histórico.'),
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
          ...datos,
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
        this.conteosBandejas.actualizar();
        this.cargarHistoricos();
      },
      error: () => {
        this.guardandoHistorico = false;
        this.errorHistoricos = 'No se pudo importar el PDF. Verifica el cliente, los datos y que no exista ya en el historial.';
        this.cdr.markForCheck();
      },
    });
  }

  async reconstruirProcesosHistoricos(): Promise<void> {
    if (this.guardandoHistorico || !this.auth.tienePermiso('DOCUMENTOS_REFERENCIA_GESTIONAR')) return;
    const continuar = await this.confirmacion.confirmar({
      titulo: 'Reconstruir procesos históricos',
      mensaje: 'Se creará un proceso histórico por cada informe importado.',
      detalle: 'Los registros quedarán identificados como reconstrucción documental y no representarán pagos nuevos.',
      textoConfirmar: 'Reconstruir procesos',
    });
    if (!continuar) return;
    this.guardandoHistorico = true;
    this.errorHistoricos = '';
    this.api.reconstruirProcesosHistoricos().subscribe({
      next: (resultado) => {
        this.guardandoHistorico = false;
        const nuevos = resultado.reconstruidos.filter(x => !x.yaExistia).length;
        const existentes = resultado.reconstruidos.filter(x => x.yaExistia).length;
        this.aviso = `Procesos históricos: ${nuevos} reconstruidos y ${existentes} ya existentes.`;
        this.errorHistoricos = resultado.errores.length
          ? `${resultado.errores.length} informe(s) requieren revisión antes de reconstruirse.` : '';
        this.cargar();
        this.cdr.markForCheck();
      },
      error: () => {
        this.guardandoHistorico = false;
        this.errorHistoricos = 'No se pudieron reconstruir los procesos históricos. Revisa que los resultados estén transcritos.';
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
        this.cdr.markForCheck();
      },
      error: () => this.fallar('No se pudo abrir la vista previa del informe.'),
    });
    if (informe.informeId && informe.estado !== 'ListaParaNuevaVersion') {
      abrirInforme(informe.informeId);
      return;
    }
    this.api.crearVistaPrevia(informe.ordenTrabajoId).subscribe({
      next: () => this.completar('Vista previa preparada para revisión interna. Puedes abrirla desde la bandeja.'),
      error: (error) => this.fallar(error.error?.title ?? 'No se pudo preparar la vista previa.'),
    });
  }

  async editarComplementos(informe: InformeBandeja): Promise<void> {
    if (!informe.informeId || this.procesandoId
      || (informe.estado !== 'EnRevision' && informe.estado !== 'ObservacionesPendientes')) return;
    if (this.editandoInformeId && !await this.cerrarEditor()) return;
    this.cancelarPanel();
    this.cerrarEmision();
    this.aplicandoObservacion = informe.estado === 'ObservacionesPendientes';
    this.iniciar(informe.informeId);
    this.lecturaComplementos = this.api.obtenerDatos(informe.informeId)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ datos, snapshotSha256, origen, origenActualizado }) => {
        const vacios = this.complementosVacios();
        this.complementos = { ...vacios, snapshotSha256 };
        this.complementos.sincronizarOrigen = origen?.puedeSincronizar ?? false;
        this.complementos.origenSha256 = origen?.sha256;
        this.origenActualizado = origenActualizado ?? false;
        const camposTexto = ['fechaHoraTomaMuestra', 'lugarTomaMuestra', 'responsableToma', 'muestraTomadaPor',
          'periodoEnsayo', 'temperaturaRecepcion', 'condicionRecepcion', 'contenidoEncontrado',
          'equivalencias', 'notas', 'notaDescargo', 'comentarios', 'tituloComplementario'] as const;
        for (const campo of camposTexto) this.complementos[campo] = datos[campo] ?? '';
        for (const campo of Object.keys(vacios.datosDescriptivos) as (keyof typeof vacios.datosDescriptivos)[]) {
          this.complementos.datosDescriptivos[campo] = datos[campo] ?? '';
        }
        this.complementos.organolepticos = Array.isArray(datos.organolepticos)
          ? datos.organolepticos.map(x => ({ ...x })) : [];
        this.complementos.anexos = Array.isArray(datos.anexos)
          ? datos.anexos.map(anexo => ({
            titulo: anexo.titulo ?? '',
            subtitulo: anexo.subtitulo ?? '',
            notas: anexo.notas ?? '',
            datos: Array.isArray(anexo.datos) ? anexo.datos.map(dato => ({ ...dato, unidad: dato.unidad ?? '' })) : [],
            nutricional: anexo.nutricional ? this.normalizarNutricional(anexo.nutricional) : null,
          })) : [];
        this.editandoInformeId = informe.informeId;
        this.complementosOriginales = JSON.stringify(this.complementos);
        this.procesandoId = undefined;
        this.cdr.markForCheck();
      },
      error: () => this.fallar('No se pudieron abrir los datos del informe.'),
    });
  }

  agregarAnexo(): void {
    this.complementos.anexos.push({
      titulo: 'Información nutricional', subtitulo: '', notas: '', datos: [],
      nutricional: this.nutricionalVacio(),
    });
  }
  quitarAnexo(indice: number): void { this.complementos.anexos.splice(indice, 1); }
  cambiarTipoAnexo(indice: number, tipo: 'nutricional' | 'libre'): void {
    const anexo = this.complementos.anexos[indice];
    if (!anexo) return;
    if (tipo === 'nutricional') {
      anexo.nutricional = anexo.nutricional ?? this.nutricionalVacio();
      if (!anexo.titulo.trim()) anexo.titulo = 'Información nutricional';
    } else {
      anexo.nutricional = null;
      if (!anexo.datos.length) anexo.datos.push({ etiqueta: '', valor: '', unidad: '' });
    }
  }
  agregarFilaNutricional(indiceAnexo: number): void {
    const nutricional = this.complementos.anexos[indiceAnexo]?.nutricional;
    if (!nutricional || nutricional.filas.length >= this.nutrientesAnexo.length) return;
    nutricional.filas.push({ etiqueta: '', valor: '', unidad: '', porcentaje: '' });
  }
  quitarFilaNutricional(indiceAnexo: number, indiceFila: number): void {
    this.complementos.anexos[indiceAnexo]?.nutricional?.filas.splice(indiceFila, 1);
  }
  esNutrientePersonalizado(fila: AnexoNutricionalFila): boolean {
    if (this.nutrientesPersonalizados.has(fila)) return true;
    const opcion = this.nutrientesAnexo.find(x => x.etiqueta === fila.etiqueta);
    return !!fila.etiqueta && (!opcion || fila.unidad !== opcion.unidad);
  }
  seleccionarNutriente(indiceAnexo: number, indiceFila: number, etiqueta: string): void {
    const fila = this.complementos.anexos[indiceAnexo]?.nutricional?.filas[indiceFila];
    if (!fila) return;
    if (etiqueta === '__otro__') {
      this.nutrientesPersonalizados.add(fila);
      fila.etiqueta = '';
      fila.unidad = '';
      return;
    }
    this.nutrientesPersonalizados.delete(fila);
    fila.etiqueta = etiqueta;
    fila.unidad = this.nutrientesAnexo.find(x => x.etiqueta === etiqueta)?.unidad ?? '';
  }
  agregarDatoAnexo(indice: number): void {
    this.complementos.anexos[indice].datos.push({ etiqueta: '', valor: '', unidad: '' });
  }
  quitarDatoAnexo(anexo: number, dato: number): void { this.complementos.anexos[anexo].datos.splice(dato, 1); }

  guardarComplementos(): void {
    const id = this.editandoInformeId;
    if (!id || this.procesandoId) return;
    const parametros = this.complementos.organolepticos.map(d => d.parametro.trim().toLocaleLowerCase());
    if (this.complementos.organolepticos.some(d => !d.parametro.trim() || !d.resultado.trim())
      || new Set(parametros).size !== parametros.length) {
      this.error = 'Completa parámetro y resultado de cada característica, sin repetir parámetros, o quita la fila.';
      return;
    }
    this.iniciar(id);
    this.api.guardarComplementos(id, this.complementos).subscribe({
      next: () => {
        this.editandoInformeId = undefined;
        this.completar(this.aplicandoObservacion
          ? 'Corrección aplicada. La nueva versión está lista para revisar o emitir.'
          : 'Datos guardados. La vista previa interna se actualizó.');
      },
      error: (error) => this.fallar(error.error?.title ?? 'No se pudieron guardar los datos del informe.'),
    });
  }

  private complementosVacios(): FormularioInforme {
    return { snapshotSha256: '', datosDescriptivos: { cliente: '', direccionCliente: '', muestra: '',
      descripcion: '', lote: '', fechaElaboracion: '', fechaVencimiento: '', fechaRecepcion: '',
      contenidoDeclarado: '', tipoEnvase: '' }, fechaHoraTomaMuestra: '', lugarTomaMuestra: '', responsableToma: '',
      muestraTomadaPor: '', periodoEnsayo: '', temperaturaRecepcion: '', condicionRecepcion: '',
      contenidoEncontrado: '', organolepticos: [], equivalencias: '', notas: '', notaDescargo: '', comentarios: '',
      tituloComplementario: '', anexos: [] };
  }

  private nutricionalVacio(): AnexoNutricional {
    return {
      tamanioPorcion: '', porcionesPorEnvase: '', energiaUnidad: 'Calorías', energiaKj: '', energiaValor: '',
      energiaGrasaUnidad: 'Calorías', energiaGrasaKj: '', energiaGrasaValor: '', filas: [], comentarios: '',
    };
  }

  private normalizarNutricional(nutricional: Partial<AnexoNutricional>): AnexoNutricional {
    return {
      tamanioPorcion: nutricional.tamanioPorcion ?? '',
      porcionesPorEnvase: nutricional.porcionesPorEnvase ?? '',
      energiaUnidad: nutricional.energiaUnidad || 'Calorías',
      energiaKj: nutricional.energiaKj ?? '',
      energiaValor: nutricional.energiaValor ?? '',
      energiaGrasaUnidad: nutricional.energiaGrasaUnidad || 'Calorías',
      energiaGrasaKj: nutricional.energiaGrasaKj ?? '',
      energiaGrasaValor: nutricional.energiaGrasaValor ?? '',
      filas: Array.isArray(nutricional.filas) ? nutricional.filas.map(fila => ({
        etiqueta: fila.etiqueta ?? '', valor: fila.valor ?? '', unidad: fila.unidad ?? '',
        porcentaje: fila.porcentaje ?? '',
      })) : [],
      comentarios: nutricional.comentarios ?? '',
    };
  }

  enviarVistaPrevia(informe: InformeBandeja): void {
    if (!informe.informeId || this.procesandoId) return;
    this.iniciar(informe.informeId);
    this.api.enviarVistaPrevia(informe.informeId).subscribe({
      next: () => this.completar(`La vista previa de ${informe.numeroOrden} quedó preparada para envío.`),
      error: (error) => this.fallar(error.error?.title ?? 'No se pudo compartir la vista previa.'),
    });
  }

  get puedeEmitir(): boolean {
    return this.auth.tienePermiso('INFORME_AUTORIZAR') && this.auth.tienePermiso('INFORME_FIRMAR');
  }

  async abrirEmision(informe: InformeBandeja): Promise<void> {
    if (this.procesandoId || !this.puedeEmitir
      || (informe.informeId && informe.estado !== 'EnRevision' && informe.estado !== 'Autorizado')) return;
    if (this.editandoInformeId && !await this.cerrarEditor()) return;
    this.cancelarPanel();
    this.error = '';
    this.editandoInformeId = undefined;
    this.emision = { informe, conFirmaYSello: informe.estado === 'Autorizado' ? (informe.conFirmaYSello ?? true) : undefined };
    if (informe.estado !== 'Autorizado') this.cargarOpcionesCredenciales();
  }

  cerrarEmision(): void {
    if (this.procesandoId) return;
    this.emision = undefined;
    this.error = '';
  }

  get seleccionEmisionCompleta(): boolean {
    const e = this.emision;
    return !!e && e.conFirmaYSello !== undefined && (!e.conFirmaYSello || e.informe.estado === 'Autorizado'
      || (!this.cargandoCredenciales && !!e.firmaId && !!e.selloId
        && this.firmasDisponibles.some(f => f.id === e.firmaId) && this.sellosDisponibles.some(s => s.id === e.selloId)
        && !!this.imagenesCredenciales[e.firmaId] && !!this.imagenesCredenciales[e.selloId]));
  }

  private liberarOpcionesCredenciales(): void {
    for (const url of Object.values(this.imagenesCredenciales)) URL.revokeObjectURL(url);
    this.imagenesCredenciales = {};
  }

  private cargarOpcionesCredenciales(): void {
    this.liberarOpcionesCredenciales(); this.firmasDisponibles = []; this.sellosDisponibles = [];
    this.cargandoCredenciales = true;
    const seleccion = this.emision;
    forkJoin({ firmas: this.api.listarFirmas(), sellos: this.api.listarSellos() }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({firmas, sellos}) => {
        if (this.emision !== seleccion) return;
        this.cargandoCredenciales = false; this.firmasDisponibles = firmas; this.sellosDisponibles = sellos;
        if (seleccion) {
          seleccion.firmaId = seleccion.informe.firmaSugeridaId
            ? firmas.find(f => f.id === seleccion.informe.firmaSugeridaId)?.id : firmas.length === 1 ? firmas[0].id : undefined;
          seleccion.selloId = sellos.length === 1 ? sellos[0].id : undefined;
        }
        for (const [tipo, items] of [['firma', firmas], ['sello', sellos]] as const) for (const item of items) {
          this.api.imagenCredencial(item.id, tipo).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: blob => { if (this.emision === seleccion) { this.imagenesCredenciales[item.id] = URL.createObjectURL(blob); this.cdr.markForCheck(); } },
            error: () => { if (this.emision === seleccion) { this.error = 'No se pudo cargar una imagen institucional. Reabre la selección para comprobarla.'; this.cdr.markForCheck(); } },
          });
        }
        this.cdr.markForCheck();
      },
      error: () => { if (this.emision === seleccion) { this.cargandoCredenciales = false; this.error = 'No se pudieron consultar las firmas y sellos disponibles. Reabre la emisión.'; this.cdr.markForCheck(); } },
    });
  }

  previsualizarFormato(): void {
    const seleccion = this.emision;
    if (!seleccion || !this.seleccionEmisionCompleta || this.procesandoId || !this.puedeEmitir) return;
    this.iniciar(seleccion.informe.ordenTrabajoId);
    this.api.previsualizarFinal(seleccion.informe.ordenTrabajoId, seleccion.conFirmaYSello!, seleccion.firmaId, seleccion.selloId).subscribe({
      next: (pdf) => {
        this.procesandoId = undefined;
        this.abrir(pdf, 'vista-previa-formato-final.pdf');
      },
      error: async (error) => {
        const problema = error.error instanceof Blob ? await error.error.text().then(JSON.parse).catch(() => null) : error.error;
        this.fallar(problema?.title ?? 'No se pudo abrir la vista previa del formato final.');
      },
    });
  }

  confirmarEmision(): void {
    const seleccion = this.emision;
    if (!seleccion || !this.puedeEmitir || this.procesandoId || !this.seleccionEmisionCompleta || seleccion.conFirmaYSello === undefined) return;
    const { informe, conFirmaYSello } = seleccion;
    this.iniciar(informe.ordenTrabajoId);
    const preparar = informe.informeId
      ? of({ id: informe.informeId }) : this.api.crearVistaPrevia(informe.ordenTrabajoId);
    preparar.pipe(switchMap(({ id }) => {
      const solicitud = id + ':' + conFirmaYSello + ':' + (seleccion.firmaId ?? '') + ':' + (seleccion.selloId ?? '');
      const clave = this.clavesEmision.get(solicitud) ?? crypto.randomUUID();
      this.clavesEmision.set(solicitud, clave);
      return informe.estado === 'Autorizado'
        ? this.api.emitir(id, clave) : conFirmaYSello
          ? this.api.emitirFinal(id, true, clave, seleccion.firmaId, seleccion.selloId)
          : this.api.emitirFinal(id, false, clave);
    })).subscribe({
      next: () => {
        this.emision = undefined;
        this.completar('Informe final ' + informe.numeroOrden + ' emitido con QR de verificación.');
      },
      error: (error) => this.fallar(error.error?.title ?? 'No se pudo emitir el informe final.'),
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

  reabrirInforme(informe: InformeBandeja): void {
    if (!informe.informeId || this.procesandoId) return;
    this.iniciar(informe.informeId);
    this.api.reabrir(informe.informeId).subscribe({
      next: () => {
        this.procesandoId = undefined;
        this.vista = 'pendientes';
        this.paginaPendientes = 1;
        this.abrirEditorTrasCargar = informe.ordenTrabajoId;
        this.aviso = `El informe ${informe.numeroOrden} volvió a revisión. Completa los datos, agrega los anexos y emítelo de nuevo.`;
        this.cargar();
      },
      error: (error) => this.fallar(error.error?.title ?? 'No se pudo reabrir el informe para corrección.'),
    });
  }

  abrirPanel(informe: InformeBandeja, tipo: 'correccion' | 'anulacion'): void {
    if (!informe.informeId || this.procesandoId) return;
    this.editandoInformeId = undefined;
    this.cerrarEmision();
    this.panelAccion = { informeId: informe.informeId, tipo };
    this.motivo = '';
  }

  cancelarPanel(): void { this.panelAccion = undefined; this.motivo = ''; }

  confirmarAccion(informe: InformeBandeja): void {
    if (!informe.informeId || this.panelAccion?.informeId !== informe.informeId
      || this.procesandoId || this.motivo.trim().length < 5) return;
    this.iniciar(informe.informeId);
    const solicitud = this.panelAccion.tipo === 'correccion'
      ? this.api.solicitarCorreccion(informe.informeId, this.motivo.trim())
      : this.api.anular(informe.informeId, this.motivo.trim());
    const mensaje = this.panelAccion.tipo === 'correccion'
      ? `Se solicitó la corrección de ${informe.numeroOrden}. La versión revisada conservará el historial.`
      : `El informe ${informe.numeroOrden} quedó anulado. El PDF emitido se conserva para auditoría.`;
    solicitud.subscribe({
      next: () => { this.cancelarPanel(); this.completar(mensaje); },
      error: (error) => this.fallar(error.error?.title ?? 'No se pudo registrar la acción solicitada.'),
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
        this.cargarFirmaImagen();
      },
      error: () => this.fallar('No se pudo guardar la firma. Usa una imagen PNG o JPEG de hasta 2 MB.'),
    });
  }

  seleccionarSello(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.archivoSello = input.files?.[0];
  }

  guardarSello(): void {
    if (!this.archivoSello || this.procesandoId) return;
    this.iniciar('sello');
    this.api.registrarSello(this.archivoSello).subscribe({
      next: (sello) => {
        this.selloActivo = sello;
        this.archivoSello = undefined;
        this.procesandoId = undefined;
        this.aviso = 'Sello institucional actualizado. El anterior quedó desactivado.';
        this.cargarSelloImagen();
      },
      error: () => this.fallar('No se pudo guardar el sello. Usa una imagen PNG o JPEG de hasta 2 MB.'),
    });
  }

  abrirInformeFinal(item: InformeFinalVista): void {
    if (item.historico) {
      this.descargarHistorico(item.historico);
      return;
    }
    const informe = item.informe;
    if (!informe?.informeId) return;
    if (informe.estado !== 'Emitido' || !this.auth.tienePermiso('INFORME_AUTORIZAR')) {
      this.descargar(informe);
      return;
    }
    this.iniciar(informe.informeId);
    this.api.asegurarFormatoFinal(informe.informeId, crypto.randomUUID()).subscribe({
      next: (resultado) => {
        const actualizado: InformeBandeja = {
          ...informe,
          informeId: resultado.id,
          numeroVersion: resultado.numeroVersion,
          estado: resultado.estado,
          documentoFinalId: resultado.documentoFinalId,
        };
        const fueActualizado = resultado.id !== informe.informeId;
        this.procesandoId = undefined;
        if (fueActualizado) {
          this.aviso = `El PDF de ${informe.numeroOrden} se actualizó automáticamente al formato institucional vigente.`;
          this.cargar();
        }
        this.descargar(actualizado);
      },
      error: (error) => this.fallar(error.error?.title ?? 'No se pudo preparar el informe final para abrirlo.'),
    });
  }

  etiquetaEstado(estado?: EstadoInforme): string {
    return ({
      EnRevision: 'En revisión', CorreccionSolicitada: 'Corrección solicitada',
      ObservacionesPendientes: 'Observaciones del cliente', EnCorreccionAnalisis: 'Devuelto a análisis',
      ListaParaNuevaVersion: 'Orden devuelta a Informes',
      Autorizado: 'Autorizado', Emitido: 'Emitido', Anulado: 'Anulado',
    } as Record<EstadoInforme, string>)[estado || 'EnRevision'];
  }

  private cargarFirma(): void {
    this.api.obtenerFirmaActiva().subscribe({
      next: (firma) => { this.firmaActiva = firma; this.cargarFirmaImagen(); },
      error: () => { this.firmaActiva = undefined; this.reemplazarImagenInstitucional('firma'); },
    });
  }

  private cargarSello(): void {
    this.api.obtenerSelloActivo().subscribe({
      next: (sello) => { this.selloActivo = sello; this.cargarSelloImagen(); },
      error: () => { this.selloActivo = undefined; this.reemplazarImagenInstitucional('sello'); },
    });
  }

  private cargarFirmaImagen(): void {
    this.api.obtenerFirmaImagen().subscribe({
      next: (imagen) => this.reemplazarImagenInstitucional('firma', imagen),
      error: () => this.reemplazarImagenInstitucional('firma'),
    });
  }

  private cargarSelloImagen(): void {
    this.api.obtenerSelloImagen().subscribe({
      next: (imagen) => this.reemplazarImagenInstitucional('sello', imagen),
      error: () => this.reemplazarImagenInstitucional('sello'),
    });
  }

  private reemplazarImagenInstitucional(tipo: 'firma' | 'sello', imagen?: Blob): void {
    const anterior = tipo === 'firma' ? this.firmaImagenUrl : this.selloImagenUrl;
    if (anterior) URL.revokeObjectURL(anterior);
    const nueva = imagen ? URL.createObjectURL(imagen) : undefined;
    if (tipo === 'firma') this.firmaImagenUrl = nueva;
    else this.selloImagenUrl = nueva;
    this.cdr.markForCheck();
  }

  private liberarImagenesInstitucionales(): void {
    if (this.firmaImagenUrl) URL.revokeObjectURL(this.firmaImagenUrl);
    if (this.selloImagenUrl) URL.revokeObjectURL(this.selloImagenUrl);
    this.firmaImagenUrl = undefined;
    this.selloImagenUrl = undefined;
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
