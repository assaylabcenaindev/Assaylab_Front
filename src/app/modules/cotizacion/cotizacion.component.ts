import { crearConteosBandejas } from '../../core/services/conteos-bandejas';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, OnDestroy, ViewChild, inject } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, Subscription, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatosMuestraComponent } from './datos-muestra.component';
import { DatosCotizacionComponent } from './datos-cotizacion.component';
import { FichaFormulaCotizacionComponent, etiquetaTipoFormula } from './ficha-formula-cotizacion.component';
import { DialogoAccesibleDirective } from '../../shared/directives/dialogo-accesible.directive';
import { FechaAppPipe } from '../../shared/fecha-app.pipe';
import { FechaInputComponent } from '../../shared/fecha-input.component';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import {
  ActualizarCotizacionRequest,
  CotizacionRespuesta,
  CotizacionesService,
  LineaCotizacionRespuesta,
  FormulaCotizacion,
  DatosCotizacionRespuesta,
} from '../../core/services/cotizaciones.service';
import {
  AnalisisCatalogo,
  FiltrosSolicitudes,
  SolicitudRespuesta,
  SolicitudesService,
} from '../../core/services/solicitudes.service';

@Component({
  selector: 'app-cotizacion',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, DatosMuestraComponent, DatosCotizacionComponent, DialogoAccesibleDirective, FichaFormulaCotizacionComponent, FechaAppPipe, FechaInputComponent],
  templateUrl: './cotizacion.component.html',
  styleUrl: './cotizacion.component.css',
})
export class CotizacionComponent implements OnInit, OnDestroy {
  readonly conteosBandejas = crearConteosBandejas('procesos');
  private readonly fb = inject(FormBuilder);
  private readonly cotizacionesApi = inject(CotizacionesService);
  private readonly solicitudesApi = inject(SolicitudesService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly sanitizer = inject(DomSanitizer);
  editorAbierto = false;
  modoDescuento: 'monto' | 'porcentaje' = 'monto';
  actualizarPrecios = false;
  datosAbiertos = false;
  vistaPdf?: SafeResourceUrl;
  private urlPdf?: string;
  cargandoVista = false;
  formulasPorAnalisis: Record<string, FormulaCotizacion[]> = {};
  cargandoFormulas: Record<string, boolean> = {};
  erroresFormulas: Record<string, string> = {};
  readonly etiquetaTipoFormula = etiquetaTipoFormula;
  @ViewChild(DatosMuestraComponent) datosMuestra?: DatosMuestraComponent;
  @ViewChild(DatosCotizacionComponent) datosCotizacion?: DatosCotizacionComponent;
  async cerrarDetalle(): Promise<void> {
    if (this.guardando || this.emitiendo || this.creandoVersion || this.cargando || this.datosMuestra?.guardando || this.datosCotizacion?.guardando) return;
    if (((this.formulario.dirty && !this.esSoloLectura) || this.datosMuestra?.modificado || this.datosCotizacion?.modificado) && !await this.confirmacion.confirmar({
      titulo: 'Volver al listado', mensaje: 'Hay cambios de cotización o de muestra sin guardar.',
      textoConfirmar: 'Descartar y volver',
    })) return;
    this.cotizacion = undefined;
    this.editorAbierto = false;
    this.datosAbiertos = false;
    this.cerrarVistaPrevia();
    this.historial = [];
    this.solicitudEnEdicion = undefined;
    this.formulario.reset();
    this.formulario.markAsPristine();
    this.error = '';
    this.aviso = '';
  }
  readonly filtrosSolicitudes = this.fb.nonNullable.group({ cliente: '', identificacion: '', numeroOrden: '' });
  readonly tamanoSolicitudes = 20;
  paginaSolicitudes = 1;
  totalSolicitudes = 0;
  cargandoSolicitudes = false;
  errorSolicitudes = '';
  private filtrosAplicados: FiltrosSolicitudes = {};
  private peticionSolicitudes?: Subscription;
  private solicitudEnEdicion?: SolicitudRespuesta;

  readonly formulario = this.fb.nonNullable.group({
    solicitudId: ['', Validators.required],
    descuento: [0, [Validators.min(0), Validators.pattern(/^(?:\d+(?:\.\d*)?|\.\d+)$/)]],
    porcentajeImpuesto: [0, [Validators.min(0), Validators.max(100), Validators.pattern(/^(?:\d+(?:\.\d*)?|\.\d+)$/)]],
    vigenteHasta: [''],
    observaciones: [''],
    lineas: this.fb.array([this.nuevaLinea()]),
  });

  solicitudes: SolicitudRespuesta[] = [];
  catalogo: AnalisisCatalogo[] = [];
  historial: CotizacionRespuesta[] = [];
  cotizacion?: CotizacionRespuesta;
  analisisNuevoId = '';
  filtroAnalisis = '';
  motivoNuevaVersion = '';
  cargando = false;
  guardando = false;
  emitiendo = false;
  creandoVersion = false;
  descargandoDocumento = false;
  aviso = '';
  error = '';
  private claveEmision?: string;
  private claveNuevaVersion?: string;

  ngOnDestroy(): void { this.cerrarVistaPrevia(); }
  async abrirDatos(): Promise<void> {
    if (this.formulario.dirty) { this.error='Guarda primero los ítems y condiciones antes de abrir los datos compartidos.'; return; }
    if(this.datosAbiertos){await this.datosCotizacion?.pedirCerrar();return;}
    this.editorAbierto=false;this.datosAbiertos=true;
  }
  datosGuardados(r: DatosCotizacionRespuesta): void {
    if (!this.cotizacion) return;
    this.cotizacion = {...this.cotizacion, version:r.version, numeroDocumento:r.numeroDocumento,
      datosModificadosEn:r.datosModificadosEn ?? this.cotizacion.datosModificadosEn};
    if(this.solicitudEnEdicion)this.solicitudEnEdicion={...this.solicitudEnEdicion,version:r.versionSolicitud};
    this.datosAbiertos=false;
    this.aviso='Datos de cotización verificados. Las versiones anteriores permanecen intactas.';
  }
  abrirVistaPrevia(): void {
    if (!this.cotizacion || this.cargandoVista) return;
    if (this.formulario.dirty || this.datosAbiertos) { this.error='Guarda y cierra los datos antes de abrir la vista previa.'; return; }
    this.cargandoVista=true;this.error='';
    this.cotizacionesApi.vistaPrevia(this.cotizacion.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next:blob=>{
        this.cerrarVistaPrevia();this.urlPdf=URL.createObjectURL(blob);
        this.vistaPdf=this.sanitizer.bypassSecurityTrustResourceUrl(this.urlPdf);
        this.cargandoVista=false;this.cdr.markForCheck();
      },
      error:()=>{this.cargandoVista=false;this.error='No se pudo generar la vista previa interna. Comprueba la plantilla activa.';this.cdr.markForCheck();},
    });
  }
  cerrarVistaPrevia(): void {
    if (this.urlPdf) URL.revokeObjectURL(this.urlPdf);
    this.urlPdf=undefined;this.vistaPdf=undefined;
  }
  cargarFormulas(analisisId: string, seleccionadaId?: string): void {
    const existentes = this.formulasPorAnalisis[analisisId];
    if (existentes && (!seleccionadaId || existentes.some(f => f.id === seleccionadaId))) return;
    this.cargandoFormulas[analisisId] = true;
    this.erroresFormulas[analisisId] = '';
    this.cotizacionesApi.formulas(analisisId, seleccionadaId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: f => {
        const porId = new Map((this.formulasPorAnalisis[analisisId] ?? []).map(x => [x.id, x]));
        f.forEach(x => porId.set(x.id, x));
        this.formulasPorAnalisis[analisisId] = [...porId.values()];
        this.cargandoFormulas[analisisId] = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoFormulas[analisisId] = false;
        this.erroresFormulas[analisisId] = 'No se pudieron consultar las variantes. Reintenta sin perder tus datos.';
        this.cdr.markForCheck();
      },
    });
  }
  formulaSeleccionada(indice: number): FormulaCotizacion | undefined {
    const linea = this.lineas.at(indice);
    return this.formulasPorAnalisis[linea.get('analisisId')?.value]?.find(f => f.id === linea.get('formulaVersionId')?.value);
  }
  seleccionarFormula(indice:number, id:string): void {
    if (this.esSoloLectura) return;
    const linea=this.lineas.at(indice);
    if (linea.get('formulaVersionId')?.value === id) return;
    if (!id) {
      linea.patchValue({formulaVersionId:'',metodoNorma:'',limiteCuantificacion:'',unidad:'',soloCotizacion:false});
      this.formulario.markAsDirty();
      return;
    }
    const formula=this.formulasPorAnalisis[linea.get('analisisId')?.value]?.find(f=>f.id===id);
    if (!formula) return;
    if (!formula.metodoNorma || formula.activa === false) {
      this.error = 'Elige una variante activa con método documentado. Las versiones históricas se conservan solo para consulta.';
      return;
    }
    this.error = '';
    linea.patchValue({formulaVersionId:id,descripcion:formula.nombre,metodoNorma:formula.metodoNorma ?? '',
      limiteCuantificacion:formula.limiteCuantificacion ?? '',unidad:formula.unidadResultado,soloCotizacion:formula.soloCotizacion});
    this.formulario.markAsDirty();
  }

  get lineas(): FormArray { return this.formulario.controls.lineas; }
  get solicitudSeleccionada(): SolicitudRespuesta | undefined {
    const id = this.formulario.controls.solicitudId.value;
    return this.solicitudEnEdicion?.id === id ? this.solicitudEnEdicion : this.solicitudes.find((x) => x.id === id);
  }
  get catalogoDisponible(): AnalisisCatalogo[] {
    const usados = new Set(this.lineas.controls.map((control) => control.get('analisisId')?.value as string));
    return this.catalogo.filter((analisis) => !usados.has(analisis.id));
  }
  get catalogoFiltrado(): AnalisisCatalogo[] {
    const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();
    const texto = normalizar(this.filtroAnalisis);
    return this.catalogo.filter((analisis) =>
      !texto || normalizar(`${analisis.codigo} ${analisis.nombre}`).includes(texto));
  }
  yaAgregado(id: string): boolean { return this.lineas.controls.some(linea => linea.get('analisisId')?.value === id); }
  get esBorrador(): boolean { return this.cotizacion?.estado === 'borrador'; }
  get esEmitida(): boolean { return this.cotizacion?.estado === 'emitida'; }
  get puedeCrearNuevaVersion(): boolean {
    return this.esEmitida && !this.historial.some((version) => version.estado === 'borrador');
  }
  get esSoloLectura(): boolean { return !!this.cotizacion && !this.esBorrador; }
  get subtotalEstimado(): number {
    return this.redondear(this.lineas.controls.reduce((total, control) => {
      const cantidad = Number(control.get('cantidad')?.value ?? 0);
      const precio = Number(control.get('precioUnitario')?.value ?? 0);
      return total + this.redondear(cantidad * precio);
    }, 0));
  }
  get descuentoEstimado(): number {
    const valor = Math.max(Number(this.formulario.controls.descuento.value), 0);
    return this.redondear(Math.min(this.modoDescuento === 'porcentaje'
      ? this.subtotalEstimado * Math.min(valor, 100) / 100 : valor, this.subtotalEstimado));
  }
  get impuestoEstimado(): number {
    const porcentaje = Math.min(Math.max(Number(this.formulario.controls.porcentajeImpuesto.value), 0), 100);
    return this.redondear((this.subtotalEstimado - this.descuentoEstimado) * porcentaje / 100);
  }
  get totalEstimado(): number {
    return this.redondear(this.subtotalEstimado - this.descuentoEstimado + this.impuestoEstimado);
  }

  ngOnInit(): void {
    this.conteosBandejas.actualizar();
    this.cargarSolicitudes();
    const numeroOrden = this.route?.snapshot.queryParamMap.get('numeroOrden');
    if (numeroOrden) this.abrirPorNumeroOrden(numeroOrden);
  }

  get hayFiltrosSolicitudes(): boolean { return Object.values(this.filtrosAplicados).some((valor) => !!valor?.trim()); }
  get totalPaginasSolicitudes(): number { return Math.max(1, Math.ceil(this.totalSolicitudes / this.tamanoSolicitudes)); }
  get inicioSolicitudes(): number { return this.totalSolicitudes ? (this.paginaSolicitudes - 1) * this.tamanoSolicitudes + 1 : 0; }
  get finSolicitudes(): number { return Math.min(this.paginaSolicitudes * this.tamanoSolicitudes, this.totalSolicitudes); }

  buscarSolicitudes(): void {
    this.filtrosAplicados = this.filtrosSolicitudes.getRawValue();
    this.cargarSolicitudes(1);
  }

  limpiarFiltrosSolicitudes(): void {
    this.filtrosSolicitudes.reset();
    this.filtrosAplicados = {};
    this.cargarSolicitudes(1);
  }

  cambiarPaginaSolicitudes(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginasSolicitudes || this.cargandoSolicitudes || this.cargando) return;
    this.cargarSolicitudes(pagina);
  }

  reintentarSolicitudes(): void { this.cargarSolicitudes(this.paginaSolicitudes); }

  prepararCotizacion(solicitud: SolicitudRespuesta): void {
    if (this.cargando || this.cotizacion) return;
    this.solicitudEnEdicion = solicitud;
    this.formulario.controls.solicitudId.setValue(solicitud.id);
    this.cambiarSolicitud();
    this.crearBorrador();
  }

  cantidadAnalisis(solicitud: SolicitudRespuesta): number {
    const porMuestra = solicitud.muestras.reduce((total, muestra) => total + (muestra.analisisIds?.length ?? 0), 0);
    return porMuestra || solicitud.analisisIds.length;
  }

  cambiarSolicitud(): void {
    this.aviso = '';
    this.error = '';
    this.catalogo = [];
    this.analisisNuevoId = '';
    this.filtroAnalisis = '';
    const solicitud = this.solicitudSeleccionada;
    if (!solicitud) {
      this.cdr.markForCheck();
      return;
    }
    this.solicitudesApi.analisisDisponibles().subscribe({
      next: (analisis) => { this.catalogo = analisis; this.cdr.markForCheck(); },
      error: () => {
        this.error = 'No se pudo cargar el catálogo asociado a la solicitud.';
        this.cdr.markForCheck();
      },
    });
  }

  crearBorrador(): void {
    if (this.cargando) return;
    const solicitudId = this.formulario.controls.solicitudId.value;
    const solicitud = this.solicitudSeleccionada;
    if (!solicitudId || !solicitud) {
      this.error = 'Selecciona una solicitud aprobada por el cliente.';
      return;
    }
    if (solicitud.estado.toUpperCase() === 'COTIZADA') {
      this.abrirCotizacionPersistida(solicitud);
      return;
    }
    this.cargando = true;
    this.error = '';
    this.aviso = '';
    this.cotizacionesApi.crearDesdeSolicitud(solicitudId).pipe(timeout(45000), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (cotizacion) => {
        this.historial = [cotizacion];
        this.aplicarCotizacion(cotizacion);
        this.cargando = false;
        this.aviso = `Borrador ${cotizacion.numeroOrden} V${cotizacion.numeroVersion} preparado por el servidor.`;
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.cargando = false;
        if (error.status === 409) {
          this.abrirCotizacionPersistida(solicitud);
          return;
        }
        this.error = error.status === 422
          ? 'La solicitud aún no fue aprobada por el cliente o no dispone de precios vigentes.'
          : 'No se pudo preparar la cotización.';
        this.cdr.markForCheck();
      },
    });
  }

  cambiarSeleccion(): void {
    this.solicitudEnEdicion = undefined;
    this.cotizacion = undefined;
    this.historial = [];
    this.catalogo = [];
    this.analisisNuevoId = '';
    this.filtroAnalisis = '';
    this.motivoNuevaVersion = '';
    this.claveEmision = undefined;
    this.claveNuevaVersion = undefined;
    this.aviso = '';
    this.error = '';
    this.formulario.reset({
      solicitudId: '',
      descuento: 0,
      porcentajeImpuesto: 0,
      vigenteHasta: '',
      observaciones: '',
    });
    this.lineas.clear();
    this.lineas.push(this.nuevaLinea());
    this.formulario.markAsPristine();
    this.cargarSolicitudes(this.paginaSolicitudes);
  }

  agregarAnalisis(): void {
    const analisis = this.catalogoDisponible.find((x) => x.id === this.analisisNuevoId);
    if (!analisis) {
      this.error = 'Selecciona un análisis disponible.';
      return;
    }
    if (analisis.precioVigente == null) {
      this.error = 'El análisis no tiene un precio vigente; debe configurarse antes de cotizar.';
      return;
    }
    if (this.lineas.length === 1 && !this.lineas.at(0).get('analisisId')?.value) this.lineas.clear();
    this.lineas.push(this.nuevaLinea({
      analisisId: analisis.id,
      codigo: analisis.codigo,
      descripcion: analisis.nombre,
      metodoNorma: analisis.metodoNorma,
      unidad: analisis.unidad,
      cantidad: 1,
      precioUnitario: analisis.precioVigente,
      subtotal: this.redondear(analisis.precioVigente),
    }));
    this.cargarFormulas(analisis.id);
    this.analisisNuevoId = '';
    this.formulario.markAsDirty();
    this.claveEmision = undefined;
    this.error = '';
  }

  quitarLinea(indice: number): void {
    if (this.esSoloLectura) return;
    this.lineas.removeAt(indice);
    if (this.lineas.length === 0) this.lineas.push(this.nuevaLinea());
    this.formulario.markAsDirty();
    this.claveEmision = undefined;
  }

  guardar(): void {
    if (!this.cotizacion || !this.esBorrador) return;
    this.formulario.markAllAsTouched();
    const payload = this.construirPayload();
    if (this.formulario.invalid || payload.lineas.length === 0) {
      this.error = 'Agrega al menos un análisis y usa cantidades positivas.';
      return;
    }
    if (this.modoDescuento === 'porcentaje' && Number(this.formulario.controls.descuento.value) > 100) {
      this.error = 'El descuento general no puede superar el 100 %.';
      return;
    }
    if (this.modoDescuento === 'monto' && Number(this.formulario.controls.descuento.value) > this.subtotalEstimado) {
      this.error = 'El descuento no puede superar el subtotal estimado.';
      return;
    }
    this.guardando = true;
    this.error = '';
    this.aviso = '';
    this.cotizacionesApi.actualizar(this.cotizacion.id, this.cotizacion.version, payload).subscribe({
      next: (cotizacion) => {
        this.actualizarHistorial(cotizacion);
        this.aplicarCotizacion(cotizacion);
        this.guardando = false;
        this.aviso = 'Borrador guardado; los importes mostrados fueron confirmados por el servidor.';
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.guardando = false;
        this.error = this.mensajeError(error.status, 'No se pudo guardar la cotización.');
        this.cdr.markForCheck();
      },
    });
  }

  emitir(): void {
    if (!this.cotizacion || !this.esBorrador) return;
    if (this.lineasValidas().length === 0) {
      this.error = 'No se puede emitir una cotización sin ítems.';
      return;
    }
    if (this.formulario.dirty) {
      this.error = 'Guarda los cambios antes de emitir.';
      return;
    }
    if (this.datosAbiertos) { this.error='Guarda y cierra los datos de cotización antes de emitir.'; return; }
    if(this.cotizacion.preciosPendientes?.length){this.error='Hay productos sin precio verificado. Configúralos en Catálogo y precios y guarda tomando los precios vigentes.';this.editorAbierto=true;return;}
    if (this.lineas.controls.some(l=>!l.get('formulaVersionId')?.value || !l.get('metodoNorma')?.value)) {
      this.error='Selecciona una fórmula con método documentado para cada producto.';this.editorAbierto=true;return;
    }
    this.claveEmision ??= crypto.randomUUID();
    this.emitiendo = true;
    this.error = '';
    this.aviso = '';
    this.cotizacionesApi.emitir(this.cotizacion.id, this.cotizacion.version, this.claveEmision).subscribe({
      next: (cotizacion) => {
        if (cotizacion.cotizacionOrigenId) {
          this.historial = this.historial.map((version) =>
            version.id === cotizacion.cotizacionOrigenId
              ? { ...version, estado: 'reemplazada' }
              : version);
        }
        this.actualizarHistorial(cotizacion);
        this.conteosBandejas.actualizar();
        this.aplicarCotizacion(cotizacion);
        this.emitiendo = false;
        this.aviso = `Cotización ${cotizacion.numeroOrden} V${cotizacion.numeroVersion} emitida e inmutable.`;
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.emitiendo = false;
        this.error = this.mensajeError(error.status, 'No se pudo emitir la cotización.');
        this.cdr.markForCheck();
      },
    });
  }

  crearNuevaVersion(): void {
    if (!this.cotizacion || !this.puedeCrearNuevaVersion) return;
    const motivo = this.motivoNuevaVersion.trim();
    if (!motivo) {
      this.error = 'Indica el motivo de la nueva versión.';
      return;
    }

    const origen = this.cotizacion;
    this.claveNuevaVersion ??= crypto.randomUUID();
    this.creandoVersion = true;
    this.error = '';
    this.aviso = '';
    this.cotizacionesApi.crearNuevaVersion(
      origen.id,
      origen.version,
      motivo,
      this.claveNuevaVersion,
    ).subscribe({
      next: (cotizacion) => {
        this.historial = this.ordenarHistorial([
          ...this.historial.filter((version) => version.id !== cotizacion.id),
          cotizacion,
        ]);
        this.aplicarCotizacion(cotizacion);
        this.motivoNuevaVersion = '';
        this.claveNuevaVersion = undefined;
        this.creandoVersion = false;
        this.aviso = `Versión V${cotizacion.numeroVersion} creada como borrador; V${origen.numeroVersion} seguirá vigente hasta emitir la nueva versión.`;
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.creandoVersion = false;
        this.error = this.mensajeError(error.status, 'No se pudo crear la nueva versión.');
        this.cdr.markForCheck();
      },
    });
  }

  async seleccionarVersion(version: CotizacionRespuesta): Promise<void> {
    if (this.guardando || this.emitiendo || this.creandoVersion || this.datosCotizacion?.guardando) return;
    if ((this.formulario.dirty || this.datosCotizacion?.modificado) && !await this.confirmacion.confirmar({
      titulo:'Cambiar versión',mensaje:'Hay cambios sin guardar.',textoConfirmar:'Descartar y abrir versión'}))return;
    this.datosAbiertos=false;this.cerrarVistaPrevia();
    this.aplicarCotizacion(version);
    this.motivoNuevaVersion = '';
    this.claveNuevaVersion = undefined;
    this.error = '';
    this.aviso = `V${version.numeroVersion} abierta en modo ${version.estado === 'borrador' ? 'edición' : 'solo lectura'}.`;
  }

  descargarPdf(): void {
    const cotizacion = this.cotizacion;
    if (!cotizacion?.documentoId || this.descargandoDocumento) return;

    this.descargandoDocumento = true;
    this.error = '';
    this.aviso = '';
    this.cotizacionesApi.descargarDocumento(cotizacion.id).subscribe({
      next: (archivo) => {
        const url = URL.createObjectURL(archivo);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = `cotizacion-${cotizacion.numeroDocumento ?? cotizacion.numeroOrden}-v${cotizacion.numeroVersion}.pdf`;
        enlace.click();
        URL.revokeObjectURL(url);
        this.descargandoDocumento = false;
        this.aviso = `Documento de la versión V${cotizacion.numeroVersion} descargado.`;
        this.cdr.markForCheck();
      },
      error: (error) => {
        this.descargandoDocumento = false;
        this.error = error.status === 409
          ? 'El documento no se descargó porque falló la verificación de integridad.'
          : error.status === 404
            ? 'El documento ya no está disponible.'
            : 'No se pudo descargar el documento.';
        this.cdr.markForCheck();
      },
    });
  }

  private cargarSolicitudes(pagina = 1): void {
    this.peticionSolicitudes?.unsubscribe();
    this.paginaSolicitudes = pagina;
    this.cargandoSolicitudes = true;
    this.errorSolicitudes = '';
    this.peticionSolicitudes = this.solicitudesApi.listar(pagina, this.tamanoSolicitudes, '', 'pendientesCotizacion', this.filtrosAplicados).pipe(
      timeout(25000), takeUntilDestroyed(this.destroyRef), finalize(() => {
        this.cargandoSolicitudes = false;
        this.cdr.markForCheck();
      }),
    ).subscribe({
      next: (respuesta) => {
        this.solicitudes = respuesta.items;
        this.totalSolicitudes = respuesta.total;
        if (pagina > this.totalPaginasSolicitudes) {
          queueMicrotask(() => {
            if (!this.destroyRef.destroyed && this.paginaSolicitudes === pagina) this.cargarSolicitudes(this.totalPaginasSolicitudes);
          });
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.solicitudes = [];
        this.errorSolicitudes = 'No se pudieron consultar las solicitudes pendientes de cotización. Intenta nuevamente.';
        this.cdr.markForCheck();
      },
    });
  }

  private abrirPorNumeroOrden(numeroOrden: string): void {
    this.cargando = true;
    this.solicitudesApi.listar(1, 20, '', 'todas', { numeroOrden }).pipe(
      timeout(25000), takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (pagina) => {
        const solicitud = pagina.items.find((item) => item.numeroOrden === numeroOrden);
        this.cargando = false;
        if (!solicitud) {
          this.error = 'No se encontró la solicitud indicada. Puedes buscarla en la tabla.';
        } else if (solicitud.estado.toUpperCase() === 'SOLICITUDAPROBADA') {
          this.filtrosSolicitudes.controls.numeroOrden.setValue(numeroOrden);
          this.buscarSolicitudes();
        } else {
          this.solicitudEnEdicion = solicitud;
          this.formulario.controls.solicitudId.setValue(solicitud.id);
          this.cambiarSolicitud();
          this.abrirCotizacionPersistida(solicitud);
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false;
        this.error = 'No se pudo abrir la cotización indicada. Puedes volver a intentarlo desde seguimiento.';
        this.cdr.markForCheck();
      },
    });
  }

  private abrirCotizacionPersistida(solicitud: SolicitudRespuesta): void {
    this.cargando = true;
    this.error = '';
    this.cotizacionesApi.listarPorNumeroOrden(solicitud.numeroOrden).pipe(timeout(25000), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (historial) => {
        this.cargando = false;
        this.historial = this.ordenarHistorial(historial);
        const vigente = this.historial[0];
        if (!vigente) {
          this.error = 'No se encontró una cotización persistida para el proceso.';
        } else {
          this.aplicarCotizacion(vigente);
          this.aviso = `Cotización ${vigente.numeroOrden} V${vigente.numeroVersion} recuperada desde el servidor.`;
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false;
        this.error = 'No se pudo recuperar la cotización persistida.';
        this.cdr.markForCheck();
      },
    });
  }

  private nuevaLinea(linea?: Partial<LineaCotizacionRespuesta>) {
    return this.fb.nonNullable.group({
      id: [linea?.id ?? ''],
      analisisId: [linea?.analisisId ?? ''],
      codigo: [linea?.codigo ?? ''],
      descripcion: [linea?.descripcion ?? ''],
      metodoNorma: [linea?.metodoNorma ?? ''],
      formulaVersionId: [linea?.formulaVersionId ?? ''],
      limiteCuantificacion: [linea?.limiteCuantificacion ?? ''],
      soloCotizacion: [linea?.soloCotizacion ?? false],
      unidad: [linea?.unidad ?? ''],
      cantidad: [linea?.cantidad ?? 1, [Validators.min(0.000001), Validators.pattern(/^(?:\d+(?:\.\d*)?|\.\d+)$/)]],
      precioUnitario: [linea?.precioUnitario ?? 0],
      subtotal: [linea?.subtotal ?? 0],
    });
  }

  private aplicarCotizacion(cotizacion: CotizacionRespuesta): void {
    this.cotizacion = cotizacion;
    this.modoDescuento = 'monto';
    this.formulario.patchValue({
      solicitudId: cotizacion.solicitudId,
      descuento: cotizacion.descuento,
      porcentajeImpuesto: cotizacion.porcentajeImpuesto,
      vigenteHasta: cotizacion.vigenteHasta ?? '',
      observaciones: cotizacion.observaciones ?? '',
    });
    this.lineas.clear();
    cotizacion.lineas.forEach((linea) => {this.lineas.push(this.nuevaLinea(linea)); if (linea.analisisId) this.cargarFormulas(linea.analisisId, linea.formulaVersionId ?? undefined);});
    if (!cotizacion.lineas.length) this.lineas.push(this.nuevaLinea());
    this.formulario.markAsPristine();
    this.claveEmision = undefined;
    this.actualizarPrecios = false;
  }

  private actualizarHistorial(cotizacion: CotizacionRespuesta): void {
    this.historial = this.ordenarHistorial([
      ...this.historial.filter((version) => version.id !== cotizacion.id),
      cotizacion,
    ]);
  }

  private ordenarHistorial(historial: CotizacionRespuesta[]): CotizacionRespuesta[] {
    return [...historial].sort((a, b) => b.numeroVersion - a.numeroVersion);
  }

  private construirPayload(): ActualizarCotizacionRequest {
    const raw = this.formulario.getRawValue();
    return {
      lineas: this.lineasValidas(),
      descuento: this.descuentoEstimado,
      porcentajeImpuesto: Number(raw.porcentajeImpuesto),
      vigenteHasta: this.opcional(raw.vigenteHasta),
      observaciones: this.opcional(raw.observaciones),
      ...(this.actualizarPrecios ? {actualizarPrecios:true} : {}),
    };
  }

  private lineasValidas(): Array<{ analisisId: string; cantidad: number; formulaVersionId?: string }> {
    return this.lineas.getRawValue()
      .filter((linea) => !!linea.analisisId)
      .map((linea) => ({ analisisId: linea.analisisId, cantidad: Number(linea.cantidad),
        ...(linea.formulaVersionId ? {formulaVersionId:linea.formulaVersionId} : {}) }));
  }

  private mensajeError(estado: number, predeterminado: string): string {
    if (estado === 412) return 'La cotización cambió en otra sesión; recárgala antes de continuar.';
    if (estado === 409) return 'La cotización ya fue emitida o su estado no permite esta operación.';
    if (estado === 422) return 'El servidor rechazó los ítems o parámetros comerciales.';
    return predeterminado;
  }

  private opcional(valor: string): string | undefined { return valor.trim() || undefined; }
  private redondear(valor: number): number { return Math.round((valor + Number.EPSILON) * 100) / 100; }
}
