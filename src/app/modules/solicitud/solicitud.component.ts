import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import {
  AnalisisCatalogo,
  CasoEstudio,
  ClienteEntrada,
  EntregaSolicitudEntrada,
  GrupoEstadoSolicitud,
  MuestraEntrada,
  SolicitudPayload,
  SolicitudRespuesta,
  SolicitudesService,
} from '../../core/services/solicitudes.service';

type PestanaSolicitud = 'crear' | 'guardadas';

function fechasCoherentes(control: AbstractControl): ValidationErrors | null {
  const elaboracion = control.get('fechaElaboracion')?.value as string | undefined;
  const vencimiento = control.get('fechaVencimiento')?.value as string | undefined;
  return elaboracion && vencimiento && elaboracion > vencimiento ? { fechasIncoherentes: true } : null;
}

@Component({
  selector: 'app-solicitud',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './solicitud.component.html',
  styleUrl: './solicitud.component.css',
})
export class SolicitudComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly api = inject(SolicitudesService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);
  private cargaAnalisis = 0;
  private casoAnterior = '';
  readonly camposOrganolepticos = [
    { clave: 'color', etiqueta: 'Color' }, { clave: 'olor', etiqueta: 'Olor' },
    { clave: 'sabor', etiqueta: 'Sabor' }, { clave: 'textura', etiqueta: 'Textura' },
    { clave: 'aspecto', etiqueta: 'Aspecto' }, { clave: 'estado', etiqueta: 'Estado' },
    { clave: 'apariencia', etiqueta: 'Apariencia' },
  ];
  readonly opcionesOrganolepticas = [
    'Característico', 'Característica', 'Blanda', 'Homogéneo', 'Homogénea',
    'Sólido', 'Semisólido', 'Líquido',
  ];

  readonly formulario = this.fb.nonNullable.group({
    cliente: this.fb.nonNullable.group({
      identificacion: ['', [Validators.required, Validators.pattern(/^\d{10,13}$/)]],
      razonSocial: ['', Validators.required],
      email: ['', Validators.email],
      telefono: [''],
      celular: [''],
      direccion: [''],
    }),
    datosInforme: this.fb.nonNullable.group({
      razonSocial: [''],
      direccion: [''],
      destinatario: [''],
      identificacion: ['', Validators.pattern(/^\d{10,13}$/)],
      telefono: [''],
      email: ['', Validators.email],
    }),
    tipoServicio: [''],
    numeroOfertaServicios: [''],
    casoEstudioId: [''],
    muestras: this.fb.array([this.nuevaMuestra()]),
    analisisIds: this.fb.nonNullable.control<string[]>([]),
    entrega: this.fb.nonNullable.group({
      formaInforme: [''],
      entregadoPor: [''],
      recibidoPor: [''],
      fechaEnvio: [''],
      fechaRecepcion: [''],
    }),
  });

  casos: CasoEstudio[] = [];
  analisis: AnalisisCatalogo[] = [];
  solicitudes: SolicitudRespuesta[] = [];
  pestanaActiva: PestanaSolicitud = 'crear';
  filtro = '';
  grupoEstado: GrupoEstadoSolicitud = 'todas';
  paginaSolicitudes = 1;
  totalSolicitudes = 0;
  readonly tamanoPagina = 20;
  busquedaAnalisis = '';
  cargando = false;
  cargandoSolicitud = false;
  guardando = false;
  enviandoRevisionId?: string;
  aviso = '';
  error = '';
  faltantes: string[] = [];
  editando?: SolicitudRespuesta;
  pasoActual = 1;
  readonly pasos = [
    { numero: 1, titulo: 'Facturación', descripcion: 'Quién paga y recibe la factura.' },
    { numero: 2, titulo: 'Datos del informe', descripcion: 'Quién aparecerá en el certificado final.' },
    { numero: 3, titulo: 'Servicio', descripcion: 'Tipo de trabajo y referencia comercial.' },
    { numero: 4, titulo: 'Muestras', descripcion: 'Identificación inicial y trazabilidad posterior.' },
    { numero: 5, titulo: 'Análisis', descripcion: 'Pruebas solicitadas al laboratorio.' },
    { numero: 6, titulo: 'Entrega', descripcion: 'Cómo se entregará el informe cuando esté terminado.' },
  ];

  get muestras(): FormArray { return this.formulario.controls.muestras; }
  get seleccionados(): string[] { return this.formulario.controls.analisisIds.value; }
  get analisisFiltrados(): AnalisisCatalogo[] {
    const termino = this.normalizarTexto(this.busquedaAnalisis);
    if (!termino) return this.analisis;
    return this.analisis.filter((x) =>
      this.normalizarTexto(`${x.codigo} ${x.nombre}`).includes(termino));
  }
  get analisisMicrobiologicos(): AnalisisCatalogo[] { return this.analisisFiltrados.filter((x) => x.tipo.toUpperCase().includes('MICRO')); }
  get analisisFisicoquimicos(): AnalisisCatalogo[] { return this.analisisFiltrados.filter((x) => !x.tipo.toUpperCase().includes('MICRO')); }
  get faltantesLegibles(): string[] { return this.faltantes.map((x) => this.etiquetaFaltante(x)); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('SOLICITUD_EDITAR'); }
  get formularioEditable(): boolean { return !this.editando || this.puedeModificar(this.editando); }
  get totalPaginas(): number { return Math.max(1, Math.ceil(this.totalSolicitudes / this.tamanoPagina)); }

  cambiarPestana(pestana: PestanaSolicitud): void {
    this.pestanaActiva = pestana;
    this.error = '';
    if (pestana === 'guardadas') this.cargarSolicitudes(this.filtro, this.paginaSolicitudes);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  nuevaSolicitud(): void {
    if (this.formulario.dirty && !confirm('Hay cambios sin guardar. ¿Deseas iniciar una solicitud nueva?')) return;
    this.editando = undefined;
    this.faltantes = [];
    this.aviso = '';
    this.error = '';
    this.pasoActual = 1;
    this.casoAnterior = '';
    this.analisis = [];
    this.busquedaAnalisis = '';
    this.formulario.reset();
    this.formulario.enable({ emitEvent: false });
    this.muestras.clear();
    this.muestras.push(this.nuevaMuestra());
    this.formulario.markAsPristine();
    this.pestanaActiva = 'crear';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  irAlPaso(paso: number): void {
    this.pasoActual = Math.min(6, Math.max(1, paso));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  continuarPaso(): void { this.irAlPaso(this.pasoActual + 1); }
  regresarPaso(): void { this.irAlPaso(this.pasoActual - 1); }

  ngOnInit(): void {
    this.api.casos().subscribe({
      next: (x) => { this.casos = x; this.cdr.markForCheck(); },
      error: () => { this.error = 'No se pudieron cargar los casos de estudio.'; this.cdr.markForCheck(); },
    });
    this.cargarSolicitudes();
  }

  nuevaMuestra(valor?: Partial<MuestraEntrada>) {
    return this.fb.nonNullable.group({
      id: [valor?.id ?? ''],
      nombre: [valor?.nombre ?? ''],
      matriz: [valor?.matriz ?? ''],
      cantidad: [valor?.cantidad ?? ''],
      observaciones: [valor?.observaciones ?? ''],
      marca: [valor?.marca ?? ''],
      lote: [valor?.lote ?? ''],
      fechaElaboracion: [valor?.fechaElaboracion ?? ''],
      fechaVencimiento: [valor?.fechaVencimiento ?? ''],
      conservacion: [valor?.conservacion ?? ''],
      descripcion: [valor?.descripcion ?? ''],
      fechaHoraToma: [valor?.fechaHoraToma ?? ''],
      lugarToma: [valor?.lugarToma ?? ''],
      muestraTomadaPor: [valor?.muestraTomadaPor ?? 'Cliente'],
      fechaRecepcion: [valor?.fechaRecepcion ?? ''],
      periodoEnsayoInicio: [valor?.periodoEnsayoInicio ?? ''],
      periodoEnsayoFin: [valor?.periodoEnsayoFin ?? ''],
      condicionesRecepcion: [valor?.condicionesRecepcion ?? ''],
      temperaturaRecepcion: [valor?.temperaturaRecepcion ?? ''],
      contenidoDeclarado: [valor?.contenidoDeclarado ?? ''],
      contenidoEncontrado: [valor?.contenidoEncontrado ?? ''],
      tipoEnvase: [valor?.tipoEnvase ?? ''],
      organolepticos: this.fb.nonNullable.group({
        color: [valor?.organolepticos?.color ?? ''], olor: [valor?.organolepticos?.olor ?? ''],
        sabor: [valor?.organolepticos?.sabor ?? ''], textura: [valor?.organolepticos?.textura ?? ''],
        aspecto: [valor?.organolepticos?.aspecto ?? ''], estado: [valor?.organolepticos?.estado ?? ''],
        apariencia: [valor?.organolepticos?.apariencia ?? ''],
      }),
      informacionSanitariaNutricional: this.fb.nonNullable.group({
        aplica: [valor?.informacionSanitariaNutricional?.aplica ?? false],
        tipoEmpaque: [valor?.informacionSanitariaNutricional?.tipoEmpaque ?? ''],
        tamanosPresentacion: [valor?.informacionSanitariaNutricional?.tamanosPresentacion ?? ''],
        tiempoVidaUtil: [valor?.informacionSanitariaNutricional?.tiempoVidaUtil ?? ''],
        tamanoPorcion: [valor?.informacionSanitariaNutricional?.tamanoPorcion ?? ''],
      }),
      superficie: this.fb.nonNullable.group({
        aplica: [valor?.superficie?.aplica ?? false],
        descripcion: [valor?.superficie?.descripcion ?? ''],
        tipo: [valor?.superficie?.tipo ?? ''],
        dimensionAreaMuestreada: [valor?.superficie?.dimensionAreaMuestreada ?? ''],
        diluciones: [valor?.superficie?.diluciones ?? ''],
      }),
      validacionDesinfectante: this.fb.nonNullable.group({
        aplica: [valor?.validacionDesinfectante?.aplica ?? false],
        tiemposAccion: [valor?.validacionDesinfectante?.tiemposAccion ?? ''],
      }),
    }, { validators: fechasCoherentes });
  }

  agregarMuestra(): void { this.muestras.push(this.nuevaMuestra()); }

  quitarMuestra(indice: number): void {
    if (this.muestras.length <= 1) return;
    const datos = this.muestras.at(indice).getRawValue();
    const tieneDatos = Object.entries(datos).some(([clave, valor]) => clave !== 'id' && typeof valor === 'string' && valor.trim());
    if (tieneDatos && !confirm('La muestra contiene datos. ¿Deseas quitarla?')) return;
    this.muestras.removeAt(indice);
  }

  copiarFacturacionAlInforme(): void {
    const cliente = this.formulario.controls.cliente.getRawValue();
    this.formulario.controls.datosInforme.patchValue({
      razonSocial: cliente.razonSocial,
      direccion: cliente.direccion,
      identificacion: cliente.identificacion,
      telefono: cliente.telefono || cliente.celular,
      email: cliente.email,
    });
  }

  cambiarCaso(): void {
    const nuevo = this.formulario.controls.casoEstudioId.value;
    if (this.seleccionados.length && !confirm('Cambiar el caso quitará los análisis seleccionados. ¿Deseas continuar?')) {
      this.formulario.controls.casoEstudioId.setValue(this.casoAnterior);
      return;
    }
    this.casoAnterior = nuevo;
    this.busquedaAnalisis = '';
    this.formulario.controls.analisisIds.setValue([]);
    this.cargarAnalisis(nuevo);
  }

  alternarAnalisis(id: string, marcado: boolean): void {
    const ids = new Set(this.seleccionados);
    marcado ? ids.add(id) : ids.delete(id);
    this.formulario.controls.analisisIds.setValue([...ids]);
  }

  estaSeleccionado(id: string): boolean { return this.seleccionados.includes(id); }
  guardarBorrador(): void { this.guardar(); }

  validar(): void {
    this.faltantes = [];
    this.error = '';
    if (!this.editando) { this.error = 'Guarda primero el borrador para validar la solicitud.'; return; }
    if (!this.puedeModificar(this.editando)) { this.error = 'Esta solicitud está bloqueada mientras el cliente la revisa o después de su aprobación.'; return; }
    this.api.validar(this.editando.id).subscribe({
      next: (respuesta) => {
        this.faltantes = respuesta.faltantes;
        this.editando = { ...this.editando!, version: respuesta.version, estado: respuesta.completa ? 'COMPLETA' : 'INCOMPLETA' };
        this.agregarListado(this.editando);
        this.aviso = respuesta.completa ? 'Solicitud completa.' : 'Solicitud incompleta; revisa los campos indicados.';
        this.cdr.markForCheck();
      },
      error: () => { this.error = 'No se pudo validar la solicitud.'; this.cdr.markForCheck(); },
    });
  }

  guardar(): void {
    this.error = '';
    this.aviso = '';
    if (this.editando && !this.puedeModificar(this.editando)) {
      this.error = 'Esta solicitud ya no admite edición en su estado actual.';
      return;
    }
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) {
      this.error = 'Corrige identificaciones, correos o fechas antes de guardar. Los mínimos de negocio se revisan con “Validar mínimos”.';
      return;
    }
    this.guardando = true;
    const payload = this.construirPayload();
    const llamada = this.editando
      ? this.api.actualizar(this.editando.id, this.editando.version, payload)
      : this.api.crear(payload);
    llamada.subscribe({
      next: (respuesta) => {
        this.editando = respuesta;
        this.agregarListado(respuesta);
        this.guardando = false;
        this.aviso = `Borrador ${respuesta.numeroOrden} guardado.`;
        this.cdr.markForCheck();
      },
      error: (e) => {
        this.guardando = false;
        this.error = e.status === 412
          ? 'La solicitud cambió en otra sesión; recárgala antes de editar.'
          : e.status === 409
            ? 'La solicitud ya no admite edición en su estado actual.'
            : 'No se pudo guardar la solicitud.';
        this.cdr.markForCheck();
      },
    });
  }

  editar(solicitud: SolicitudRespuesta): void {
    this.cargandoSolicitud = true;
    this.editando = solicitud;
    this.pestanaActiva = 'crear';
    this.api.obtener(solicitud.id).subscribe({
      next: (persistida) => {
        this.aplicarSolicitud(persistida);
        this.cargandoSolicitud = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoSolicitud = false;
        this.aviso = `No se pudo cargar ${solicitud.numeroOrden}; no se habilitó la edición para evitar sobrescribir datos.`;
        this.editando = undefined;
        this.cdr.markForCheck();
      },
    });
  }

  enviarRevision(solicitud: SolicitudRespuesta): void {
    if (!this.puedeEnviarRevision(solicitud) || this.enviandoRevisionId) return;
    if (!confirm(`¿Enviar ${solicitud.numeroOrden} al cliente para que revise y apruebe la solicitud?`)) return;
    this.enviandoRevisionId = solicitud.id;
    this.error = '';
    this.aviso = '';
    this.api.enviarRevision(solicitud.id).subscribe({
      next: (actualizada) => {
        this.enviandoRevisionId = undefined;
        this.agregarListado(actualizada);
        if (this.editando?.id === actualizada.id) this.aplicarSolicitud(actualizada);
        this.aviso = `${actualizada.numeroOrden} fue enviada al cliente para revisión.`;
        this.cdr.markForCheck();
      },
      error: (e) => {
        this.enviandoRevisionId = undefined;
        this.error = e.status === 409
          ? 'La solicitud debe estar completa, tener correo y no encontrarse ya en revisión.'
          : 'No se pudo enviar la solicitud al cliente.';
        this.cdr.markForCheck();
      },
    });
  }

  puedeModificar(solicitud: SolicitudRespuesta): boolean {
    return ['BORRADOR', 'INCOMPLETA', 'COMPLETA', 'CORRECCIONSOLICITADA'].includes(solicitud.estado.toUpperCase());
  }

  puedeEnviarRevision(solicitud: SolicitudRespuesta): boolean {
    return this.puedeEditar && solicitud.estado.toUpperCase() === 'COMPLETA';
  }

  estadoLegible(estado: string): string {
    const etiquetas: Record<string, string> = {
      PENDIENTEREVISIONCLIENTE: 'En revisión del cliente',
      CORRECCIONSOLICITADA: 'Corrección solicitada',
      SOLICITUDAPROBADA: 'Aprobada para cotizar',
      CERRADARECHAZADA: 'Rechazada / dada de baja',
    };
    return etiquetas[estado.toUpperCase()] ?? estado.toLowerCase().replace(/^./, (x) => x.toUpperCase());
  }

  buscar(): void {
    this.paginaSolicitudes = 1;
    this.cargarSolicitudes(this.filtro, 1);
  }

  cambiarGrupoEstado(): void { this.buscar(); }

  cambiarPagina(direccion: -1 | 1): void {
    const nueva = this.paginaSolicitudes + direccion;
    if (nueva < 1 || nueva > this.totalPaginas || this.cargando) return;
    this.cargarSolicitudes(this.filtro, nueva);
  }

  cargarSolicitudes(filtro = '', paginaActual = 1): void {
    this.cargando = true;
    this.api.listar(paginaActual, this.tamanoPagina, filtro, this.grupoEstado).subscribe({
      next: (pagina) => {
        this.solicitudes = pagina.items;
        this.paginaSolicitudes = pagina.pagina;
        this.totalSolicitudes = pagina.total;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => { this.error = 'No se pudo cargar el listado persistente de solicitudes.'; this.cargando = false; this.cdr.markForCheck(); },
    });
  }

  private aplicarSolicitud(solicitud: SolicitudRespuesta): void {
    this.editando = solicitud;
    this.formulario.patchValue({
      cliente: solicitud.cliente,
      datosInforme: solicitud.datosInforme ?? {},
      tipoServicio: solicitud.tipoServicio ?? '',
      numeroOfertaServicios: solicitud.numeroOfertaServicios ?? '',
      casoEstudioId: solicitud.casoEstudioId ?? '',
      analisisIds: solicitud.analisisIds,
      entrega: solicitud.entrega ?? {},
    });
    this.casoAnterior = solicitud.casoEstudioId ?? '';
    this.cargarAnalisis(this.casoAnterior);
    this.muestras.clear();
    solicitud.muestras.forEach((muestra) => this.muestras.push(this.nuevaMuestra(muestra)));
    if (!solicitud.muestras.length) this.muestras.push(this.nuevaMuestra());
    if (this.puedeModificar(solicitud)) this.formulario.enable({ emitEvent: false });
    else this.formulario.disable({ emitEvent: false });
    this.formulario.markAsPristine();
    this.agregarListado(solicitud);
    this.aviso = this.puedeModificar(solicitud)
      ? `Editando ${solicitud.numeroOrden}. Verifica los datos antes de actualizar.`
      : `Consultando ${solicitud.numeroOrden} en modo de solo lectura.`;
  }

  private cargarAnalisis(casoId: string): void {
    const numeroCarga = ++this.cargaAnalisis;
    this.analisis = [];
    if (!casoId) { this.cdr.markForCheck(); return; }
    this.api.analisisPorCaso(casoId).subscribe({
      next: (analisis) => {
        if (numeroCarga !== this.cargaAnalisis) return;
        this.analisis = analisis;
        this.cdr.markForCheck();
      },
      error: () => {
        if (numeroCarga !== this.cargaAnalisis) return;
        this.error = 'No se pudieron cargar los análisis del caso.';
        this.cdr.markForCheck();
      },
    });
  }

  private construirPayload(): SolicitudPayload {
    const raw = this.formulario.getRawValue();
    return {
      cliente: this.limpiarObjeto(raw.cliente) as ClienteEntrada,
      datosInforme: this.limpiarObjeto(raw.datosInforme),
      tipoServicio: this.opcional(raw.tipoServicio),
      numeroOfertaServicios: this.opcional(raw.numeroOfertaServicios),
      casoEstudioId: this.opcional(raw.casoEstudioId),
      analisisIds: raw.analisisIds,
      muestras: raw.muestras.map((muestra) => ({
        ...this.limpiarObjeto({
          id: muestra.id,
          nombre: muestra.nombre,
          matriz: muestra.matriz,
          cantidad: muestra.cantidad,
          observaciones: muestra.observaciones,
          marca: muestra.marca,
          lote: muestra.lote,
          fechaElaboracion: muestra.fechaElaboracion,
          fechaVencimiento: muestra.fechaVencimiento,
          conservacion: muestra.conservacion,
          descripcion: muestra.descripcion, fechaHoraToma: muestra.fechaHoraToma, lugarToma: muestra.lugarToma,
          muestraTomadaPor: muestra.muestraTomadaPor, fechaRecepcion: muestra.fechaRecepcion,
          periodoEnsayoInicio: muestra.periodoEnsayoInicio, periodoEnsayoFin: muestra.periodoEnsayoFin,
          condicionesRecepcion: muestra.condicionesRecepcion, temperaturaRecepcion: muestra.temperaturaRecepcion,
          contenidoDeclarado: muestra.contenidoDeclarado, contenidoEncontrado: muestra.contenidoEncontrado,
          tipoEnvase: muestra.tipoEnvase,
        }),
        organolepticos: this.limpiarObjeto(muestra.organolepticos),
        informacionSanitariaNutricional: this.limpiarObjeto(muestra.informacionSanitariaNutricional),
        superficie: this.limpiarObjeto(muestra.superficie),
        validacionDesinfectante: this.limpiarObjeto(muestra.validacionDesinfectante),
      })) as MuestraEntrada[],
      entrega: this.limpiarObjeto(raw.entrega) as EntregaSolicitudEntrada,
    };
  }

  private limpiarObjeto<T extends Record<string, unknown>>(objeto: T): T {
    return Object.fromEntries(Object.entries(objeto).map(([clave, valor]) => [clave, typeof valor === 'string' ? this.opcional(valor) : valor])) as T;
  }

  private opcional(valor: string): string | undefined { return valor.trim() || undefined; }
  private normalizarTexto(valor: string): string {
    return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();
  }
  private agregarListado(solicitud: SolicitudRespuesta): void { this.solicitudes = [solicitud, ...this.solicitudes.filter((x) => x.id !== solicitud.id)]; }

  private etiquetaFaltante(clave: string): string {
    const normalizada = clave.replace(/^muestras\.[^.]+\./, 'muestra.');
    const etiquetas: Record<string, string> = {
      'cliente.razonSocial': 'Razón social de facturación',
      analisis: 'Al menos un análisis',
      muestras: 'Al menos una muestra',
      'muestra.nombre': 'Nombre de la muestra',
      'muestra.informacionSanitariaNutricional.tipoEmpaque': 'Tipo de empaque',
      'muestra.informacionSanitariaNutricional.tamanosPresentacion': 'Tamaños de presentación',
      'muestra.informacionSanitariaNutricional.tiempoVidaUtil': 'Tiempo de vida útil',
      'muestra.informacionSanitariaNutricional.tamanoPorcion': 'Tamaño de porción',
      'muestra.superficie.descripcion': 'Descripción de la superficie',
      'muestra.superficie.tipo': 'Tipo de superficie',
      'muestra.superficie.dimensionAreaMuestreada': 'Dimensión del área muestreada',
      'muestra.superficie.diluciones': 'Diluciones',
      'muestra.validacionDesinfectante.tiemposAccion': 'Tiempos de acción del desinfectante',
    };
    return etiquetas[normalizada] ?? clave;
  }
}
