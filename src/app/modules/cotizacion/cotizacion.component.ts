import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, Subscription, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  ActualizarCotizacionRequest,
  CotizacionRespuesta,
  CotizacionesService,
  LineaCotizacionRespuesta,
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
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './cotizacion.component.html',
  styleUrl: './cotizacion.component.css',
})
export class CotizacionComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cotizacionesApi = inject(CotizacionesService);
  private readonly solicitudesApi = inject(SolicitudesService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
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
    const texto = this.filtroAnalisis.trim().toLocaleLowerCase();
    return this.catalogoDisponible.filter((analisis) =>
      !texto || `${analisis.codigo} ${analisis.nombre}`.toLocaleLowerCase().includes(texto));
  }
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
    return this.redondear(Math.min(Math.max(Number(this.formulario.controls.descuento.value), 0), this.subtotalEstimado));
  }
  get impuestoEstimado(): number {
    const porcentaje = Math.min(Math.max(Number(this.formulario.controls.porcentajeImpuesto.value), 0), 100);
    return this.redondear((this.subtotalEstimado - this.descuentoEstimado) * porcentaje / 100);
  }
  get totalEstimado(): number {
    return this.redondear(this.subtotalEstimado - this.descuentoEstimado + this.impuestoEstimado);
  }

  ngOnInit(): void {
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
    if (payload.descuento > this.subtotalEstimado) {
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

  seleccionarVersion(version: CotizacionRespuesta): void {
    if (this.guardando || this.emitiendo || this.creandoVersion) return;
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
        enlace.download = `cotizacion-${cotizacion.numeroOrden}-v${cotizacion.numeroVersion}.pdf`;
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
      unidad: [linea?.unidad ?? ''],
      cantidad: [linea?.cantidad ?? 1, [Validators.min(0.000001), Validators.pattern(/^(?:\d+(?:\.\d*)?|\.\d+)$/)]],
      precioUnitario: [linea?.precioUnitario ?? 0],
      subtotal: [linea?.subtotal ?? 0],
    });
  }

  private aplicarCotizacion(cotizacion: CotizacionRespuesta): void {
    this.cotizacion = cotizacion;
    this.formulario.patchValue({
      solicitudId: cotizacion.solicitudId,
      descuento: cotizacion.descuento,
      porcentajeImpuesto: cotizacion.porcentajeImpuesto,
      vigenteHasta: cotizacion.vigenteHasta ?? '',
      observaciones: cotizacion.observaciones ?? '',
    });
    this.lineas.clear();
    cotizacion.lineas.forEach((linea) => this.lineas.push(this.nuevaLinea(linea)));
    if (!cotizacion.lineas.length) this.lineas.push(this.nuevaLinea());
    this.formulario.markAsPristine();
    this.claveEmision = undefined;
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
      descuento: Number(raw.descuento),
      porcentajeImpuesto: Number(raw.porcentajeImpuesto),
      vigenteHasta: this.opcional(raw.vigenteHasta),
      observaciones: this.opcional(raw.observaciones),
    };
  }

  private lineasValidas(): Array<{ analisisId: string; cantidad: number }> {
    return this.lineas.getRawValue()
      .filter((linea) => !!linea.analisisId)
      .map((linea) => ({ analisisId: linea.analisisId, cantidad: Number(linea.cantidad) }));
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
