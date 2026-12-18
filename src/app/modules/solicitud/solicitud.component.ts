import { crearConteosBandejas } from '../../core/services/conteos-bandejas';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { EtiquetaInformeComponent } from '../../shared/etiqueta-informe.component';
import { OrganolepticosEditorComponent } from '../../shared/organolepticos-editor.component';
import { FechaDocumentalComponent } from '../../shared/fecha-documental.component';
import { FechaInputComponent } from '../../shared/fecha-input.component';
import { FechaAppPipe } from '../../shared/fecha-app.pipe';
import { claveFecha } from '../../shared/fecha-formato';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Subject, Subscription, timeout, debounceTime, finalize, map, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import { SolicitudBorradorSesionService } from '../../core/services/solicitud-borrador-sesion.service';
import {
  AnalisisCatalogo,
  CasoEstudio,
  ClienteEntrada,
  EntregaSolicitudEntrada,
  EstadoCorreoRevision,
  GrupoEstadoSolicitud,
  MuestraEntrada,
  MuestraTrazabilidadEntrada,
  OrganolepticosEntrada,
  SeccionAnalisis,
  SolicitudPayload,
  SolicitudRespuesta,
  SolicitudesService,
} from '../../core/services/solicitudes.service';

type PestanaSolicitud = 'crear' | 'guardadas' | 'estado';

function fechasCoherentes(control: AbstractControl): ValidationErrors | null {
  const elaboracion = control.get('fechaElaboracion')?.value as string | undefined;
  const vencimiento = control.get('fechaVencimiento')?.value as string | undefined;
  const clave = (valor: string | undefined) => claveFecha(valor ?? '');
  const desde = clave(elaboracion); const hasta = clave(vencimiento);
  const precision = Math.min(desde.length, hasta.length);
  return desde && hasta && desde.slice(0, precision) > hasta.slice(0, precision) ? { fechasIncoherentes: true } : null;
}

@Component({
  selector: 'app-solicitud',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, EtiquetaInformeComponent, OrganolepticosEditorComponent,
    FechaDocumentalComponent, FechaInputComponent, FechaAppPipe],
  templateUrl: './solicitud.component.html',
  styleUrl: './solicitud.component.css',
})
export class SolicitudComponent implements OnInit {
  readonly conteosBandejas = crearConteosBandejas('solicitudes');
  private readonly pdfSanitizer=inject(DomSanitizer);
  vistaPdf?:SafeResourceUrl;
  private pdfUrl?:string;
  cargandoPdfId?:string;
  verPdf(solicitud:SolicitudRespuesta):void {
    if(this.cargandoPdfId)return;
    this.cargandoPdfId=solicitud.id;
    this.api.documento(solicitud.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({next:blob=>{
      this.cerrarPdf();this.pdfUrl=URL.createObjectURL(blob);this.vistaPdf=this.pdfSanitizer.bypassSecurityTrustResourceUrl(this.pdfUrl);
      this.cargandoPdfId=undefined;this.cdr.markForCheck();
    },error:()=>{this.cargandoPdfId=undefined;this.aviso='No se pudo generar el PDF de la solicitud. Revisa la plantilla activa e intenta nuevamente.';this.cdr.markForCheck();}});
  }
  cerrarPdf():void {if(this.pdfUrl)URL.revokeObjectURL(this.pdfUrl);this.pdfUrl=undefined;this.vistaPdf=undefined;}

  private readonly fb = inject(FormBuilder);
  readonly api = inject(SolicitudesService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly borradorSesion = inject(SolicitudBorradorSesionService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly busquedaAnalisisCambios = new Subject<string>();
  private consultaAnalisis?: Subscription;
  private consultaSeleccionados?: Subscription;
  private consultaCorreo?: Subscription;
  private readonly fichaAnalisis = new Map<string, AnalisisCatalogo>();
  private consultaSolicitudes?: Subscription;
  private casoAnterior = '';
  private correoAutogenerado = '';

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
      formaInforme: ['digital'],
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
  grupoEstado: GrupoEstadoSolicitud = 'borradores';
  paginaSolicitudes = 1;
  totalSolicitudes = 0;
  readonly tamanoPagina = 20;
  busquedaAnalisis = '';
  paginaAnalisis = 1;
  totalAnalisisDisponibles = 0;
  readonly tamanoPaginaAnalisis = 20;
  cargandoAnalisis = false;
  errorAnalisis = '';
  explorarCatalogo = true;
  correoRevision?: EstadoCorreoRevision | null;
  cargandoCorreo = false;
  errorCorreo = '';
  indiceMuestraAnalisis = 0;
  indiceSeccionAnalisis = -1;
  cargando = false;
  cargandoSolicitud = false;
  guardando = false;
  generandoSolicitud = false;
  enviandoRevisionId?: string;
  eliminandoBorradorId?: string;
  aviso = '';
  error = '';
  mensajePaso = '';
  readonly pasosIntentados = new Set<number>();
  faltantes: string[] = [];
  editando?: SolicitudRespuesta;
  pasoActual = 1;
  readonly pasos = [
    { numero: 1, titulo: 'Facturación', descripcion: 'Quién paga y recibe la factura.' },
    { numero: 2, titulo: 'Datos del informe', descripcion: 'Quién aparecerá en el certificado final.' },
    { numero: 3, titulo: 'Muestra', descripcion: 'Datos de la única muestra solicitada.' },
    { numero: 4, titulo: 'Análisis', descripcion: 'Pruebas solicitadas al laboratorio.' },
  ];

  get muestras(): FormArray { return this.formulario.controls.muestras; }
  get seleccionados(): string[] {
    return this.indiceSeccionAnalisis < 0
      ? this.analisisSinSeccion
      : (this.seccionesActuales[this.indiceSeccionAnalisis]?.analisisIds ?? []);
  }
  get seccionesActuales(): SeccionAnalisis[] {
    return this.muestras.at(this.indiceMuestraAnalisis)?.get('seccionesAnalisis')?.value as SeccionAnalisis[] ?? [];
  }
  get analisisSinSeccion(): string[] {
    const todos = this.muestras.at(this.indiceMuestraAnalisis)?.get('analisisIds')?.value as string[] ?? [];
    const agrupados = new Set(this.seccionesActuales.flatMap((x) => x.analisisIds));
    return todos.filter((x) => !agrupados.has(x));
  }
  get resultadosCatalogo(): AnalisisCatalogo[] {
    return this.analisis.filter(item => !this.estaSeleccionado(item.id));
  }

  fichaSeleccionada(id: string): AnalisisCatalogo | undefined { return this.fichaAnalisis.get(id); }

  get mostrarCatalogo(): boolean {
    return this.formularioEditable && (this.explorarCatalogo || !!this.busquedaAnalisis.trim() || !this.seleccionados.length);
  }
  get totalAnalisisSeleccionados(): number {
    return this.muestras.controls.reduce((total, muestra) =>
      total + ((muestra.get('analisisIds')?.value as string[] | undefined)?.length ?? 0), 0);
  }
  get totalPaginasAnalisis(): number { return Math.max(1, Math.ceil(this.totalAnalisisDisponibles / this.tamanoPaginaAnalisis)); }
  get primerAnalisisVisible(): number { return this.totalAnalisisDisponibles ? (this.paginaAnalisis - 1) * this.tamanoPaginaAnalisis + 1 : 0; }
  get ultimoAnalisisVisible(): number { return Math.min(this.paginaAnalisis * this.tamanoPaginaAnalisis, this.totalAnalisisDisponibles); }
  get faltantesLegibles(): string[] { return this.faltantes.map((x) => this.etiquetaFaltante(x)); }
  get puedeEditar(): boolean { return this.auth.tienePermiso('SOLICITUD_EDITAR'); }
  get puedeCompletarTrazabilidad(): boolean {
    if (!this.editando || !this.auth.tienePermiso('MUESTRA_TRAZABILIDAD_EDITAR')) return false;
    return ['SOLICITUDAPROBADA', 'COTIZADA', 'APROBADA', 'PAGADA', 'ENANALISIS', 'ENINFORME']
      .includes(this.editando.estado.toUpperCase());
  }
  get formularioEditable(): boolean { return !this.editando || this.puedeModificar(this.editando); }
  get totalPaginas(): number { return Math.max(1, Math.ceil(this.totalSolicitudes / this.tamanoPagina)); }

  cambiarPestana(pestana: PestanaSolicitud): void {
    if (this.pestanaActiva === pestana) return;
    this.lecturaDetalle?.unsubscribe();
    this.cargandoSolicitud = false;
    this.consultaSolicitudes?.unsubscribe();
    this.consultaAnalisis?.unsubscribe();
    this.cargando = false;
    this.cargandoAnalisis = false;
    this.solicitudes = [];
    this.totalSolicitudes = 0;
    this.pestanaActiva = pestana;
    if (pestana === 'crear' && this.pasoActual === 4) this.prepararPasoAnalisis();
    this.error = '';
    this.paginaSolicitudes = 1;
    if (pestana === 'guardadas') {
      this.grupoEstado = 'borradores';
      this.cargarSolicitudes(this.filtro, 1);
    } else if (pestana === 'estado') {
      this.grupoEstado = 'seguimiento';
      this.cargarSolicitudes(this.filtro, 1);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async nuevaSolicitud(): Promise<void> {
    if (this.formulario.dirty) {
      const continuar = await this.confirmacion.confirmar({
        titulo: 'Iniciar una solicitud nueva',
        mensaje: 'Hay cambios sin guardar en la solicitud actual.',
        detalle: 'Si continúas, los datos que no hayas guardado como borrador se perderán.',
        textoConfirmar: 'Sí, iniciar nueva',
      });
      if (!continuar) return;
    }
    this.editando = undefined;
    this.faltantes = [];
    this.aviso = '';
    this.error = '';
    this.mensajePaso = '';
    this.pasosIntentados.clear();
    this.pasoActual = 1;
    this.casoAnterior = '';
    this.busquedaAnalisis = '';
    this.paginaAnalisis = 1;
    this.analisis = [];
    this.correoRevision = undefined;
    this.correoAutogenerado = '';
    this.explorarCatalogo = true;
    this.indiceMuestraAnalisis = 0;
    this.indiceSeccionAnalisis = -1;
    this.formulario.reset();
    this.formulario.controls.entrega.controls.formaInforme.setValue('digital', { emitEvent: false });
    this.formulario.enable({ emitEvent: false });
    this.muestras.clear();
    this.muestras.push(this.nuevaMuestra());
    this.formulario.markAsPristine();
    this.eliminarBorradorLocal();
    this.pestanaActiva = 'crear';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  irAlPaso(paso: number): void {
    const destino = Math.min(this.pasos.length, Math.max(1, paso));
    if (destino > this.pasoActual) {
      for (let actual = this.pasoActual; actual < destino; actual++) {
        if (!this.validarPaso(actual)) {
          this.pasoActual = actual;
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
      }
    }
    this.mensajePaso = '';
    this.pasoActual = destino;
    if (destino === 4) {
      this.prepararPasoAnalisis();
      this.consultarCorreoRevision();
    }
    this.persistirBorradorLocal();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  continuarPaso(): void { this.irAlPaso(this.pasoActual + 1); }
  regresarPaso(): void { this.irAlPaso(this.pasoActual - 1); }

  ngOnInit(): void {
    this.conteosBandejas.actualizar();
    this.restaurarBorradorLocal();
    this.busquedaAnalisisCambios.pipe(
      debounceTime(250),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(valor => {
      if (valor === this.busquedaAnalisis && this.pestanaActiva === 'crear' && this.pasoActual === 4 && this.mostrarCatalogo)
        this.cargarAnalisis(1);
    });
    if (this.pasoActual === 4) this.prepararPasoAnalisis();
    this.formulario.valueChanges.pipe(
      debounceTime(350),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => this.persistirBorradorLocal());
    this.formulario.controls.cliente.controls.razonSocial.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(nombre => this.sugerirCorreoCliente(nombre));
    this.destroyRef.onDestroy(() => { this.persistirBorradorLocal(); this.cerrarPdf(); });
  }

  /**
   * El correo del cliente se sugiere con la primera palabra de la razón social:
   * Usa un ejemplo de nombre sintético para la sugerencia. No reemplaza un correo
   * escrito a mano ni el de una solicitud ya guardada.
   */
  private sugerirCorreoCliente(nombre: string): void {
    const control = this.formulario.controls.cliente.controls.email;
    const actual = (control.value ?? '').trim();
    if (actual && actual !== this.correoAutogenerado) return;
    const primera = (nombre ?? '').trim().split(/\s+/)[0] ?? '';
    const usuario = primera
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9]/g, '')
      .toLowerCase();
    const correo = usuario ? `${usuario}@gmail.com` : '';
    this.correoAutogenerado = correo;
    control.setValue(correo, { emitEvent: false });
  }

  nuevaMuestra(valor?: Partial<MuestraEntrada>) {
    return this.fb.nonNullable.group({
      id: [valor?.id ?? ''],
      nombre: [valor?.id ? valor.descripcion ?? valor.nombre ?? '' : valor?.nombre ?? valor?.descripcion ?? ''],
      matriz: [valor?.matriz ?? ''],
      cantidad: [valor?.cantidad ?? ''],
      observaciones: [valor?.observaciones ?? ''],
      marca: [valor?.marca ?? ''],
      lote: [valor?.lote ?? ''],
      fechaElaboracion: [valor?.datosDocumentales?.fechaElaboracion ?? valor?.fechaElaboracion ?? ''],
      fechaVencimiento: [valor?.datosDocumentales?.fechaVencimiento ?? valor?.fechaVencimiento ?? ''],
      conservacion: [valor?.conservacion ?? ''],
      descripcion: [valor?.descripcion ?? ''],
      fechaHoraToma: [valor?.datosDocumentales?.fechaHoraToma ?? valor?.fechaHoraToma ?? ''],
      lugarToma: [valor?.lugarToma ?? ''],
      muestraTomadaPor: [valor?.muestraTomadaPor ?? ''],
      fechaRecepcion: [valor?.datosDocumentales?.fechaRecepcion ?? valor?.fechaRecepcion ?? ''],
      responsableToma: [valor?.datosDocumentales?.responsableToma ?? valor?.responsableToma ?? ''],
      periodoEnsayo: [valor?.datosDocumentales?.periodoEnsayo ?? valor?.periodoEnsayo
        ?? (valor?.periodoEnsayoInicio && valor?.periodoEnsayoFin ? `${valor.periodoEnsayoInicio} — ${valor.periodoEnsayoFin}`
          : valor?.periodoEnsayoInicio ? `Desde ${valor.periodoEnsayoInicio}` : valor?.periodoEnsayoFin ? `Hasta ${valor.periodoEnsayoFin}` : '')],
      periodoEnsayoInicio: [valor?.periodoEnsayoInicio ?? ''],
      periodoEnsayoFin: [valor?.periodoEnsayoFin ?? ''],
      temperaturaRecepcion: [valor?.temperaturaRecepcion ?? ''],
      contenidoDeclarado: [valor?.contenidoDeclarado ?? ''],
      contenidoEncontrado: [valor?.contenidoEncontrado ?? ''],
      tipoEnvase: [valor?.tipoEnvase ?? ''],
      confirmarRecepcion: [false],
      analisisIds: this.fb.nonNullable.control<string[]>(valor?.analisisIds ?? []),
      seccionesAnalisis: this.fb.nonNullable.control<SeccionAnalisis[]>(valor?.seccionesAnalisis ?? []),
      organolepticos: this.fb.nonNullable.control<OrganolepticosEntrada>({
        color: valor?.organolepticos?.color ?? '', olor: valor?.organolepticos?.olor ?? '',
        sabor: valor?.organolepticos?.sabor ?? '', textura: valor?.organolepticos?.textura ?? '',
        aspecto: valor?.organolepticos?.aspecto ?? '', estado: valor?.organolepticos?.estado ?? '',
        apariencia: valor?.organolepticos?.apariencia ?? '',
        otros: (valor?.organolepticos?.otros ?? []).map(fila => ({ ...fila })),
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

  campoConError(control: AbstractControl | null, paso: number): boolean {
    if (!control || (!this.pasosIntentados.has(paso) && !control.touched)) return false;
    return this.estaVacio(control.value) || control.invalid;
  }

  mensajeCampo(control: AbstractControl | null, etiqueta: string): string {
    if (!control || this.estaVacio(control.value)) return `${etiqueta} es obligatorio.`;
    if (control.hasError('email')) return 'Ingresa un correo electrónico válido.';
    if (control.hasError('pattern')) return `${etiqueta} no tiene un formato válido.`;
    return `Revisa el valor de ${etiqueta.toLocaleLowerCase()}.`;
  }

  faltaAnalisis(muestra: AbstractControl): boolean {
    return this.pasosIntentados.has(4) && !((muestra.get('analisisIds')?.value as string[] | undefined)?.length);
  }

  private validarPaso(paso: number): boolean {
    this.pasosIntentados.add(paso);
    this.mensajePaso = '';
    let valido = true;
    const exigir = (control: AbstractControl | null): void => {
      control?.markAsTouched();
      if (!control || this.estaVacio(control.value) || control.invalid) valido = false;
    };

    if (paso === 1) {
      const cliente = this.formulario.controls.cliente.controls;
      [cliente.identificacion, cliente.razonSocial, cliente.email, cliente.direccion].forEach(exigir);
    } else if (paso === 2) {
      const informe = this.formulario.controls.datosInforme.controls;
      [informe.razonSocial, informe.destinatario, informe.identificacion, informe.email, informe.direccion].forEach(exigir);
    } else if (paso === 3) {
      if (!this.muestras.length) valido = false;
      this.muestras.controls.forEach((muestra) => {
        if (muestra.hasError('fechasIncoherentes')) valido = false;
      });
    } else if (paso === 4) {
      this.muestras.controls.forEach((muestra) => {
        if (!((muestra.get('analisisIds')?.value as string[] | undefined)?.length)) valido = false;
        if ((muestra.get('seccionesAnalisis')?.value as SeccionAnalisis[] | undefined)
          ?.some((s) => !s.nombre.trim() || !s.analisisIds.length)) valido = false;
      });
    }

    if (!valido) {
      this.mensajePaso = paso === 4
        ? 'Selecciona al menos un análisis por muestra y completa las secciones que agregaste.'
        : paso === 3
          ? 'Revisa las fechas de la muestra: la elaboración no puede ser posterior al vencimiento.'
          : 'Completa los campos marcados con * y corrige los errores antes de continuar.';
    }
    return valido;
  }

  private estaVacio(valor: unknown): boolean {
    return valor === null || valor === undefined || (typeof valor === 'string' && !valor.trim())
      || (Array.isArray(valor) && valor.length === 0);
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

  agregarSeccion(): void {
    if (!this.formularioEditable) return;
    const secciones = [...this.seccionesActuales, { nombre: '', analisisIds: this.seccionesActuales.length ? [] : this.analisisSinSeccion }];
    this.muestras.at(this.indiceMuestraAnalisis).get('seccionesAnalisis')?.setValue(secciones);
    this.formulario.markAsDirty();
    this.seleccionarSeccion(secciones.length - 1);
  }
  renombrarSeccion(indice: number, nombre: string): void {
    if (!this.formularioEditable) return;
    const secciones = this.seccionesActuales.map((s, i) => i === indice ? { ...s, nombre } : s);
    this.muestras.at(this.indiceMuestraAnalisis).get('seccionesAnalisis')?.setValue(secciones);
    this.formulario.markAsDirty();
  }
  async quitarSeccion(indice: number): Promise<void> {
    if (!this.formularioEditable) return;
    const seccion = this.seccionesActuales[indice];
    if (!seccion) return;
    const muestra = this.muestras.at(this.indiceMuestraAnalisis);
    const moverA = this.seccionesActuales.find((_, i) => i !== indice);
    if (seccion.analisisIds.length && !await this.confirmacion.confirmar({
      titulo: 'Quitar sección',
      mensaje: `¿Quitar «${seccion.nombre || 'Sección sin nombre'}»?`,
      detalle: moverA
        ? `Sus análisis pasarán a «${moverA.nombre || 'la sección restante'}».`
        : 'Sus análisis quedarán en la lista de la muestra, sin encabezado.',
      textoConfirmar: 'Quitar sección',
    })) return;
    if (this.muestras.at(this.indiceMuestraAnalisis) !== muestra || this.seccionesActuales[indice] !== seccion) return;
    const secciones = this.seccionesActuales.filter((_, i) => i !== indice);
    if (secciones.length) secciones[0] = { ...secciones[0], analisisIds: [...secciones[0].analisisIds, ...seccion.analisisIds] };
    muestra.get('seccionesAnalisis')?.setValue(secciones);
    this.formulario.markAsDirty();
    this.seleccionarSeccion(secciones.length ? 0 : -1);
  }

  seleccionarMuestraAnalisis(indice: number): void {
    this.indiceMuestraAnalisis = Math.min(this.muestras.length - 1, Math.max(0, indice));
    this.seleccionarSeccion(this.seccionesActuales.length ? 0 : -1);
  }

  seleccionarSeccion(indice: number): void {
    this.indiceSeccionAnalisis = indice;
    this.limpiarBusquedaAnalisis();
    this.cargarFichasSeleccionadas();
  }

  cambiarBusquedaAnalisis(valor: string): void {
    if (!valor.trim()) {
      this.limpiarBusquedaAnalisis();
      return;
    }
    this.consultaAnalisis?.unsubscribe();
    this.busquedaAnalisis = valor;
    this.cargandoAnalisis = true;
    this.errorAnalisis = '';
    this.analisis = [];
    this.totalAnalisisDisponibles = 0;
    this.busquedaAnalisisCambios.next(valor);
  }

  limpiarBusquedaAnalisis(): void {
    this.consultaAnalisis?.unsubscribe();
    this.busquedaAnalisis = '';
    this.paginaAnalisis = 1;
    this.analisis = [];
    this.errorAnalisis = '';
    this.totalAnalisisDisponibles = 0;
    this.cargandoAnalisis = false;
    this.explorarCatalogo = false;
    if (this.mostrarCatalogo) this.cargarAnalisis(1);
  }

  verCatalogo(): void {
    this.explorarCatalogo = true;
    this.cargarAnalisis(1);
  }

  cambiarPaginaAnalisis(pagina: number): void {
    const destino = Math.min(this.totalPaginasAnalisis, Math.max(1, pagina));
    if (destino === this.paginaAnalisis || this.cargandoAnalisis) return;
    this.cargarAnalisis(destino);
  }

  alternarAnalisis(id: string, marcado: boolean): void {
    if (!this.formularioEditable) return;
    const muestra = this.muestras.at(this.indiceMuestraAnalisis);
    const ids = new Set(muestra.get('analisisIds')?.value as string[] ?? []);
    const secciones = this.seccionesActuales.map((s) => ({ ...s, analisisIds: s.analisisIds.filter((x) => x !== id) }));
    if (marcado) {
      ids.add(id);
      if (this.indiceSeccionAnalisis >= 0) secciones[this.indiceSeccionAnalisis].analisisIds.push(id);
    } else ids.delete(id);
    muestra.get('seccionesAnalisis')?.setValue(secciones);
    this.muestras.at(this.indiceMuestraAnalisis)?.get('analisisIds')?.setValue([...ids]);
    this.formulario.controls.analisisIds.setValue(this.analisisIdsUnicos());
    this.formulario.markAsDirty();
    if (!this.busquedaAnalisis && !this.seleccionados.length && !this.analisis.length) this.cargarAnalisis(1);
  }

  estaSeleccionado(id: string): boolean { return this.seleccionados.includes(id); }
  guardarBorrador(): void { this.guardar(); }

  guardarTrazabilidad(): void {
    if (!this.editando || !this.puedeCompletarTrazabilidad || this.guardando) return;
    if (this.muestras.controls.some(m => m.get('organolepticos')?.invalid)) {
      this.error = 'Revisa las características organolépticas: selecciona un parámetro por fila sin repetirlo o quita las filas incompletas.';
      return;
    }
    const muestras = this.muestras.controls.map((control) => {
      const muestra = control.getRawValue();
      return {
        muestraId: muestra.id,
        matriz: muestra.matriz, descripcion: muestra.nombre, lote: muestra.lote,
        fechaElaboracion: muestra.fechaElaboracion, fechaVencimiento: muestra.fechaVencimiento,
        fechaHoraToma: muestra.fechaHoraToma, lugarToma: muestra.lugarToma,
        responsableToma: muestra.responsableToma, muestraTomadaPor: muestra.muestraTomadaPor,
        organolepticos: { ...muestra.organolepticos },
      } satisfies MuestraTrazabilidadEntrada;
    }).filter((x) => !!x.muestraId);
    if (!muestras.length) { this.error = 'La solicitud no contiene muestras persistidas para completar.'; return; }
    this.guardando = true;
    this.error = '';
    this.api.actualizarTrazabilidad(this.editando.id, this.editando.version, muestras).subscribe({
      next: (actualizada) => {
        this.guardando = false;
        this.aplicarSolicitud(actualizada);
        this.aviso = 'Datos compartidos de muestra actualizados en el expediente.';
        this.cdr.markForCheck();
      },
      error: (e) => {
        this.guardando = false;
        this.error = e.status === 412
          ? 'La trazabilidad cambió en otra sesión; recarga la solicitud antes de guardar.'
          : 'No se pudieron actualizar los datos compartidos de las muestras.';
        this.cdr.markForCheck();
      },
    });
  }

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
        this.conteosBandejas.actualizar();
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
        this.eliminarBorradorLocal();
        this.agregarListado(respuesta);
        this.guardando = false;
        this.conteosBandejas.actualizar();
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

  async generarSolicitud(): Promise<void> {
    if (this.generandoSolicitud || this.guardando || this.enviandoRevisionId) return;
    if (this.editando && !this.puedeModificar(this.editando)) {
      this.error = 'Esta solicitud ya no admite cambios en su estado actual.';
      return;
    }

    this.error = '';
    this.aviso = '';
    this.faltantes = [];
    this.formulario.markAllAsTouched();
    for (let paso = 1; paso <= this.pasos.length; paso++) {
      if (!this.validarPaso(paso)) {
        this.pasoActual = paso;
        this.error = 'Completa los datos obligatorios antes de generar la solicitud de análisis.';
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }
    if (this.formulario.invalid) {
      this.error = 'Corrige los campos inválidos antes de generar la solicitud de análisis.';
      return;
    }
    const accion = this.editando?.estado.toUpperCase() === 'CORRECCIONSOLICITADA'
      ? 'actualizar y reenviar'
      : 'generar y enviar';
    const correoCliente = this.formulario.controls.cliente.controls.email.value.trim();
    const confirmarEnvio = await this.confirmacion.confirmar({
      titulo: this.editando ? 'Actualizar y reenviar solicitud' : 'Generar y enviar solicitud',
      mensaje: `¿Deseas ${accion} la solicitud de análisis al correo del cliente?`,
      detalle: correoCliente
        ? `El documento se enviará a ${correoCliente} para su revisión.`
        : 'Se generará la solicitud y se iniciará el flujo de revisión del cliente.',
      textoConfirmar: this.editando ? 'Actualizar y reenviar' : 'Generar y enviar',
    });
    if (!confirmarEnvio) return;

    this.generandoSolicitud = true;
    const payload = this.construirPayload();
    const guardado = this.editando
      ? this.api.actualizar(this.editando.id, this.editando.version, payload)
      : this.api.crear(payload);
    guardado.pipe(
      switchMap((respuesta) => {
        this.editando = respuesta;
        this.eliminarBorradorLocal();
        this.agregarListado(respuesta);
        return this.api.validar(respuesta.id).pipe(map((validacion) => ({ respuesta, validacion })));
      }),
      switchMap(({ respuesta, validacion }) => {
        this.faltantes = validacion.faltantes;
        const validada: SolicitudRespuesta = {
          ...respuesta,
          version: validacion.version,
          estado: validacion.completa ? 'COMPLETA' : 'INCOMPLETA',
        };
        this.editando = validada;
        this.agregarListado(validada);
        if (!validacion.completa) return throwError(() => ({ solicitudIncompleta: true }));
        this.enviandoRevisionId = validada.id;
        return this.api.enviarRevision(validada.id);
      }),
      finalize(() => {
        this.generandoSolicitud = false;
        this.enviandoRevisionId = undefined;
        this.cdr.markForCheck();
      }),
    ).subscribe({
      next: (actualizada) => {
        this.aplicarSolicitud(actualizada);
        this.conteosBandejas.actualizar();
        this.aviso = `${actualizada.numeroOrden} está disponible para revisión. El aviso al cliente quedó en cola de correo.`;
      },
      error: (e) => {
        if (e?.solicitudIncompleta) {
          this.error = 'La solicitud todavía está incompleta. Revisa los campos indicados y vuelve a generarla.';
          return;
        }
        this.error = e?.status === 412
          ? 'La solicitud cambió en otra sesión; recárgala antes de generar.'
          : e?.status === 409
            ? e.error?.title ?? 'No se pudo habilitar la revisión. Verifica el correo del cliente.'
            : 'No se pudo generar y enviar la solicitud de análisis.';
      },
    });
  }

  private origenDetalle: PestanaSolicitud = 'estado';
  private lecturaDetalle?: Subscription;

  volverAlListado(): void {
    this.lecturaDetalle?.unsubscribe();
    this.cargandoSolicitud = false;
    this.pestanaActiva = this.origenDetalle;
    // El formulario permanece en memoria: volver no descarta cambios ni filtros.
    this.cargarSolicitudes(this.filtro, this.paginaSolicitudes);
  }

  async editar(solicitud: SolicitudRespuesta): Promise<void> {
    if (this.formulario.dirty && this.editando?.id !== solicitud.id) {
      const continuar = await this.confirmacion.confirmar({
        titulo: 'Abrir otra solicitud', mensaje: 'Hay cambios sin guardar en el formulario actual.',
        detalle: 'Guárdalos antes de abrir otro registro si deseas conservarlos.',
        textoConfirmar: 'Abrir y descartar cambios',
      });
      if (!continuar) return;
    }
    if (this.pestanaActiva !== 'crear') this.origenDetalle = this.pestanaActiva;
    this.lecturaDetalle?.unsubscribe();
    this.cargandoSolicitud = true;
    this.error = '';
    this.pasoActual = 1;
    this.editando = solicitud;
    this.pestanaActiva = 'crear';
    this.lecturaDetalle = this.api.obtener(solicitud.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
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

  async enviarRevision(solicitud: SolicitudRespuesta): Promise<void> {
    if (!this.puedeEnviarRevision(solicitud) || this.enviandoRevisionId) return;
    const confirmarEnvio = await this.confirmacion.confirmar({
      titulo: 'Enviar solicitud a revisión',
      mensaje: `¿Enviar ${solicitud.numeroOrden} al cliente para que revise y apruebe la solicitud?`,
      detalle: 'El cliente recibirá la versión actual y podrá aprobarla o solicitar cambios.',
      textoConfirmar: 'Enviar a revisión',
    });
    if (!confirmarEnvio) return;
    this.enviandoRevisionId = solicitud.id;
    this.error = '';
    this.aviso = '';
    this.api.enviarRevision(solicitud.id).subscribe({
      next: (actualizada) => {
        this.enviandoRevisionId = undefined;
        this.agregarListado(actualizada);
        if (this.editando?.id === actualizada.id) this.aplicarSolicitud(actualizada);
        this.conteosBandejas.actualizar();
        this.aviso = `${actualizada.numeroOrden} está disponible para revisión. El aviso al cliente quedó en cola de correo.`;
        this.cdr.markForCheck();
      },
      error: (e) => {
        this.enviandoRevisionId = undefined;
        this.error = e.status === 409
          ? e.error?.title ?? 'La solicitud debe estar completa, tener correo y no encontrarse ya en revisión.'
          : 'No se pudo enviar la solicitud al cliente.';
        this.cdr.markForCheck();
      },
    });
  }

  async eliminarBorrador(solicitud: SolicitudRespuesta): Promise<void> {
    if (!this.puedeEliminarBorrador(solicitud) || this.eliminandoBorradorId) return;
    const continuar = await this.confirmacion.confirmar({
      titulo: 'Eliminar borrador',
      mensaje: `¿Deseas eliminar el borrador ${solicitud.numeroOrden}?`,
      detalle: 'Solo se eliminará el borrador. La cuenta del cliente y su información histórica se conservarán.',
      textoConfirmar: 'Continuar',
      tono: 'peligro',
    });
    if (!continuar) return;
    const confirmarEliminacion = await this.confirmacion.confirmar({
      titulo: 'Confirmación final',
      mensaje: `Esta acción eliminará definitivamente el borrador ${solicitud.numeroOrden}.`,
      detalle: 'Esta operación no se puede deshacer.',
      textoConfirmar: 'Eliminar definitivamente',
      tono: 'peligro',
    });
    if (!confirmarEliminacion) return;
    this.eliminandoBorradorId = solicitud.id;
    this.error = '';
    this.aviso = '';
    this.api.eliminarBorrador(solicitud.id, solicitud.version).subscribe({
      next: () => {
        this.eliminandoBorradorId = undefined;
        this.aviso = `El borrador ${solicitud.numeroOrden} fue eliminado.`;
        const paginaDestino = this.solicitudes.length === 1 && this.paginaSolicitudes > 1
          ? this.paginaSolicitudes - 1
          : this.paginaSolicitudes;
        this.conteosBandejas.actualizar();
        this.cargarSolicitudes(this.filtro, paginaDestino);
      },
      error: (e) => {
        this.eliminandoBorradorId = undefined;
        this.error = e.status === 412
          ? 'El borrador cambió en otra sesión. Actualiza el listado antes de volver a eliminarlo.'
          : e.status === 409
            ? 'Este registro ya avanzó en el flujo y no puede eliminarse; su historial debe conservarse.'
            : 'No se pudo eliminar el borrador.';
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

  get puedeReenviarRevision(): boolean {
    return this.puedeEditar && this.editando?.estado.toUpperCase() === 'PENDIENTEREVISIONCLIENTE'
      && this.editando.revisionCliente?.estado.toUpperCase() === 'PENDIENTE';
  }

  get estadoCorreoLegible(): string {
    const etiquetas: Record<string, string> = {
      Pendiente: 'En cola', Procesando: 'Enviando', Reintento: 'En reintento',
      Fallido: 'Envío fallido', Enviado: 'Aceptado por el servidor de correo', ArchivoLocal: 'Guardado como archivo local',
    };
    return this.correoRevision ? etiquetas[this.correoRevision.estado] : 'Sin registro de correo';
  }

  consultarCorreoRevision(): void {
    this.consultaCorreo?.unsubscribe();
    const solicitud = this.editando;
    if (!solicitud?.revisionCliente) return;
    this.cargandoCorreo = true;
    this.errorCorreo = '';
    this.consultaCorreo = this.api.estadoCorreoRevision(solicitud.id).pipe(
      timeout(15000), takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: correo => {
        if (this.editando?.id !== solicitud.id) return;
        this.correoRevision = correo;
        this.cargandoCorreo = false;
        this.cdr.markForCheck();
      },
      error: () => {
        if (this.editando?.id !== solicitud.id) return;
        this.errorCorreo = 'No se pudo consultar el estado del correo.';
        this.cargandoCorreo = false;
        this.cdr.markForCheck();
      },
    });
  }

  async reenviarCorreoRevision(): Promise<void> {
    const solicitud = this.editando;
    if (!solicitud || !this.puedeReenviarRevision || this.enviandoRevisionId) return;
    const confirmar = await this.confirmacion.confirmar({
      titulo: 'Reenviar correo de revisión',
      mensaje: `¿Reenviar el aviso de revisión de ${solicitud.numeroOrden}?`,
      detalle: this.correoRevision?.destinatario ? `Destinatario: ${this.correoRevision.destinatario}` : undefined,
      textoConfirmar: 'Reenviar correo',
    });
    if (!confirmar || this.editando?.id !== solicitud.id || this.enviandoRevisionId) return;
    this.consultaCorreo?.unsubscribe();
    this.cargandoCorreo = false;
    this.enviandoRevisionId = solicitud.id;
    this.errorCorreo = '';
    this.api.reenviarRevision(solicitud.id).pipe(
      timeout(15000), takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.enviandoRevisionId = undefined; this.cdr.markForCheck(); }),
    ).subscribe({
      next: correo => { if (this.editando?.id === solicitud.id) this.correoRevision = correo; },
      error: e => {
        if (this.editando?.id === solicitud.id)
          this.errorCorreo = e.error?.title ?? 'No se pudo solicitar el reenvío. Actualiza el estado e inténtalo otra vez.';
      },
    });
  }

  puedeEliminarBorrador(solicitud: SolicitudRespuesta): boolean {
    return this.puedeEditar && ['BORRADOR', 'INCOMPLETA'].includes(solicitud.estado.toUpperCase());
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
    this.cargarSolicitudes(this.filtro, 1);
  }

  cambiarGrupoEstado(): void { this.buscar(); }

  cambiarPagina(direccion: -1 | 1): void {
    const nueva = this.paginaSolicitudes + direccion;
    if (nueva < 1 || nueva > this.totalPaginas || this.cargando) return;
    this.cargarSolicitudes(this.filtro, nueva);
  }

  cargarSolicitudes(filtro = '', paginaActual = 1): void {
    this.consultaSolicitudes?.unsubscribe();
    this.cargando = true;
    this.error = '';
    this.consultaSolicitudes = this.api.listar(paginaActual, this.tamanoPagina, filtro, this.grupoEstado).pipe(
      timeout(15000), takeUntilDestroyed(this.destroyRef),
    ).subscribe({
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
    this.eliminarBorradorLocal();
    this.editando = solicitud;
    this.formulario.patchValue({
      cliente: solicitud.cliente,
      datosInforme: solicitud.datosInforme ?? {},
      tipoServicio: solicitud.tipoServicio ?? '',
      numeroOfertaServicios: solicitud.numeroOfertaServicios ?? '',
      casoEstudioId: solicitud.casoEstudioId ?? '',
      analisisIds: solicitud.analisisIds,
      entrega: {
        formaInforme: solicitud.entrega?.formaInforme ?? 'digital',
        entregadoPor: '', recibidoPor: '', fechaEnvio: '', fechaRecepcion: '',
      },
    });
    this.casoAnterior = solicitud.casoEstudioId ?? '';
    this.busquedaAnalisis = '';
    this.paginaAnalisis = 1;
    this.consultaCorreo?.unsubscribe();
    this.cargandoCorreo = false;
    this.correoRevision = undefined;
    this.muestras.clear();
    solicitud.muestras.slice(0, 1).forEach((muestra) => this.muestras.push(this.nuevaMuestra(muestra)));
    if (!solicitud.muestras.length) this.muestras.push(this.nuevaMuestra());
    this.indiceMuestraAnalisis = 0;
    this.indiceSeccionAnalisis = this.seccionesActuales.length ? 0 : -1;
    if (this.puedeModificar(solicitud)) this.formulario.enable({ emitEvent: false });
    else {
      this.formulario.disable({ emitEvent: false });
      if (this.puedeCompletarTrazabilidad) this.habilitarCamposTrazabilidad();
    }
    this.formulario.markAsPristine();
    this.agregarListado(solicitud);
    if (this.pasoActual === 4) this.prepararPasoAnalisis();
    if (solicitud.revisionCliente) this.consultarCorreoRevision();
    this.aviso = this.puedeModificar(solicitud)
      ? `Editando ${solicitud.numeroOrden}. Verifica los datos antes de actualizar.`
      : `Consultando ${solicitud.numeroOrden} en modo de solo lectura.`;
  }

  private prepararPasoAnalisis(): void {
    if (this.indiceSeccionAnalisis < 0 && this.seccionesActuales.length) this.indiceSeccionAnalisis = 0;
    this.cargarFichasSeleccionadas();
    this.explorarCatalogo = !this.seleccionados.length;
    if (this.mostrarCatalogo) this.cargarAnalisis(1);
  }

  cargarFichasSeleccionadas(): void {
    this.consultaSeleccionados?.unsubscribe();
    const ids = this.seleccionados.filter(id => !this.fichaAnalisis.has(id));
    if (!ids.length) return;
    this.consultaSeleccionados = this.api.analisisSeleccionados(ids).pipe(
      timeout(15000), takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: items => {
        for (const item of items) this.fichaAnalisis.set(item.id, item);
        this.cdr.markForCheck();
      },
      error: () => this.cdr.markForCheck(),
    });
  }

  cargarAnalisis(pagina = this.paginaAnalisis): void {
    this.consultaAnalisis?.unsubscribe();
    this.cargandoAnalisis = true;
    this.errorAnalisis = '';
    this.consultaAnalisis = this.api.analisisDisponiblesPaginados(pagina, this.tamanoPaginaAnalisis, this.busquedaAnalisis).pipe(
      timeout(15000), takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (respuesta) => {
        this.analisis = respuesta.items;
        for (const item of respuesta.items) this.fichaAnalisis.set(item.id, item);
        this.paginaAnalisis = respuesta.pagina;
        this.totalAnalisisDisponibles = respuesta.total;
        this.cargandoAnalisis = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoAnalisis = false;
        this.errorAnalisis = 'No se pudieron consultar los análisis disponibles.';
        this.cdr.markForCheck();
      },
    });
  }

  private habilitarCamposTrazabilidad(): void {
    const campos = ['matriz', 'nombre', 'lote', 'fechaElaboracion', 'fechaVencimiento', 'fechaHoraToma',
      'lugarToma', 'responsableToma', 'muestraTomadaPor', 'organolepticos'];
    this.muestras.controls.forEach((muestra) => campos.forEach((campo) =>
      muestra.get(campo)?.enable({ emitEvent: false })));
  }

  private construirPayload(): SolicitudPayload {
    const raw = this.formulario.getRawValue();
    return {
      cliente: this.limpiarObjeto(raw.cliente) as ClienteEntrada,
      datosInforme: this.limpiarObjeto(raw.datosInforme),
      casoEstudioId: this.opcional(raw.casoEstudioId),
      analisisIds: this.analisisIdsUnicos(),
      muestras: raw.muestras.map((muestra) => ({
        ...this.limpiarObjeto({
          id: muestra.id,
          nombre: muestra.nombre,
          matriz: muestra.matriz,
          lote: muestra.lote,
          fechaElaboracion: muestra.fechaElaboracion,
          fechaVencimiento: muestra.fechaVencimiento,
          descripcion: muestra.nombre, fechaHoraToma: muestra.fechaHoraToma, lugarToma: muestra.lugarToma,
           muestraTomadaPor: muestra.muestraTomadaPor,
          analisisIds: muestra.analisisIds,
          seccionesAnalisis: muestra.seccionesAnalisis.map((s) => ({ nombre: s.nombre.trim(), analisisIds: s.analisisIds })),
        }),
        organolepticos: { ...muestra.organolepticos },
        datosDocumentales: {
          fechaElaboracion: muestra.fechaElaboracion, fechaVencimiento: muestra.fechaVencimiento,
          fechaHoraToma: muestra.fechaHoraToma, responsableToma: muestra.responsableToma,
        },
      })) as MuestraEntrada[],
      entrega: { formaInforme: (raw.entrega.formaInforme || 'digital') as EntregaSolicitudEntrada['formaInforme'] },
    };
  }

  private limpiarObjeto<T extends Record<string, unknown>>(objeto: T): T {
    return Object.fromEntries(Object.entries(objeto).map(([clave, valor]) => [clave, typeof valor === 'string' ? this.opcional(valor) : valor])) as T;
  }

  private opcional(valor: string): string | undefined { return valor.trim() || undefined; }
  private analisisIdsUnicos(): string[] {
    return [...new Set(this.muestras.controls.flatMap((muestra) =>
      (muestra.get('analisisIds')?.value as string[] | undefined) ?? []))];
  }
  private agregarListado(solicitud: SolicitudRespuesta): void { this.solicitudes = [solicitud, ...this.solicitudes.filter((x) => x.id !== solicitud.id)]; }

  private persistirBorradorLocal(): void {
    if (this.editando || !this.formulario.dirty) return;
    this.borradorSesion.guardar({
      version: 2,
      pasoActual: this.pasoActual,
      indiceMuestraAnalisis: this.indiceMuestraAnalisis,
      formulario: this.formulario.getRawValue(),
    });
  }

  private restaurarBorradorLocal(): void {
    try {
      const estructuraFormulario = this.formulario.getRawValue();
      type DatosFormulario = typeof estructuraFormulario;
      const borrador = this.borradorSesion.obtener<DatosFormulario>();
      if (!borrador) return;
      if (![1, 2].includes(borrador.version) || !borrador.formulario) {
        this.eliminarBorradorLocal();
        return;
      }
      const { muestras, ...cabecera } = borrador.formulario;
      this.formulario.patchValue(cabecera, { emitEvent: false });
      if (!this.formulario.controls.entrega.controls.formaInforme.value)
        this.formulario.controls.entrega.controls.formaInforme.setValue('digital', { emitEvent: false });
      this.muestras.clear();
      (muestras?.length ? muestras.slice(0, 1) : [undefined]).forEach((muestra) =>
        this.muestras.push(this.nuevaMuestra(muestra as Partial<MuestraEntrada> | undefined), { emitEvent: false }));
      const paso = borrador.version === 1 && borrador.pasoActual >= 4
        ? borrador.pasoActual - 1 : borrador.pasoActual;
      this.pasoActual = Math.min(this.pasos.length, Math.max(1, paso ?? 1));
      this.indiceMuestraAnalisis = Math.min(
        this.muestras.length - 1,
        Math.max(0, borrador.indiceMuestraAnalisis ?? 0),
      );
      this.casoAnterior = this.formulario.controls.casoEstudioId.value;
      this.formulario.markAsDirty();
      this.aviso = 'Recuperamos la solicitud que estabas llenando antes de cambiar de módulo.';
    } catch {
      this.eliminarBorradorLocal();
    }
  }

  private eliminarBorradorLocal(): void {
    this.borradorSesion.limpiar();
  }

  private etiquetaFaltante(clave: string): string {
    const normalizada = clave.replace(/^muestras\.[^.]+\./, 'muestra.');
    const etiquetas: Record<string, string> = {
      'cliente.razonSocial': 'Razón social de facturación',
      'cliente.identificacion': 'RUC o cédula de facturación',
      'cliente.email': 'Correo de facturación',
      'cliente.direccion': 'Dirección de facturación',
      'datosInforme.razonSocial': 'Razón social del informe',
      'datosInforme.destinatario': 'Destinatario del informe',
      'datosInforme.identificacion': 'RUC o cédula del informe',
      'datosInforme.email': 'Correo del informe',
      'datosInforme.direccion': 'Dirección del informe',
      tipoServicio: 'Tipo de servicio',
      casoEstudioId: 'Caso de estudio',
      'entrega.formaInforme': 'Forma de entrega',
      analisis: 'Al menos un análisis',
      muestras: 'Al menos una muestra',
      'muestra.nombre': 'DESCRIPCIÓN',
      'muestra.matriz': 'MUESTRA',
      'muestra.descripcion': 'DESCRIPCIÓN',
      'muestra.muestraTomadaPor': 'MUESTRA TOMADA POR',
      'muestra.analisis': 'Al menos un análisis para cada muestra',
      'muestra.superficie.descripcion': 'Descripción de la superficie',
      'muestra.superficie.tipo': 'Tipo de superficie',
      'muestra.superficie.dimensionAreaMuestreada': 'Dimensión del área muestreada',
      'muestra.superficie.diluciones': 'Diluciones',
      'muestra.validacionDesinfectante.tiemposAccion': 'Tiempos de acción del desinfectante',
    };
    return etiquetas[normalizada] ?? clave;
  }
}
