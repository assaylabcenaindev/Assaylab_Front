import { crearConteosBandejas } from '../../core/services/conteos-bandejas';
import { CommonModule, DOCUMENT } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, HostListener, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, interval, Observable, Subscription, take, tap, throwIfEmpty, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FiltrosBandejaOrdenTrabajo, OrdenTrabajoAnalisis, OrdenTrabajoBandeja, OrdenTrabajoDetalle, PaginaAnalisisOrdenTrabajo } from '../../core/models/orden-trabajo.model';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import { OrdenesTrabajoService } from '../../core/services/ordenes-trabajo.service';
import { FechaAppPipe } from '../../shared/fecha-app.pipe';
import { FechaInputComponent } from '../../shared/fecha-input.component';
import { DatosMuestraComponent } from '../cotizacion/datos-muestra.component';

type VistaBandeja = 'general' | 'editables' | 'completadas';
const FILTROS_VACIOS: FiltrosBandejaOrdenTrabajo = { buscar: '', analista: '', estado: '', prioridad: '', desde: '', hasta: '' };
const ESTADOS_ACTIVOS = ['Pendiente', 'EnProceso'];
const ESTADOS_FINALIZADOS = ['Completada', 'EnviadaAInforme'];
interface SeccionOrden {
  clave: string;
  nombre: string;
  analisis: OrdenTrabajoAnalisis[];
}

@Component({
  selector: 'app-bandejas',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FechaAppPipe, FechaInputComponent, DatosMuestraComponent],
  templateUrl: './bandejas.component.html',
  styleUrl: './bandejas.component.css',
})
export class BandejasComponent implements OnInit {
  readonly conteosBandejas = crearConteosBandejas('ot');
  @ViewChild(DatosMuestraComponent) editorMuestra?: DatosMuestraComponent;
  private readonly api = inject(OrdenesTrabajoService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly documento = inject(DOCUMENT);

  vista: VistaBandeja = 'general';
  general: OrdenTrabajoBandeja[] = [];
  editables: OrdenTrabajoBandeja[] = [];
  completadas: OrdenTrabajoBandeja[] = [];
  detalle?: OrdenTrabajoDetalle;
  cargando = false;
  cargandoDetalle = false;
  modalDetalleAbierto = false;
  tomando = false;
  dejando = false;
  cerrando = false;
  preguntaAsignacion = false;
  error = '';
  errorDetalle = '';
  avisoRefresco = '';
  aviso = '';
  variantesSeleccionadas: Record<string, string> = {};
  seleccionandoVariante?: string;
  tomandoAnalisis?: string;
  liberandoAnalisis?: string;
  private refrescando = false;
  private peticionDetalle?: Subscription;
  private peticionBandeja?: Subscription;
  private peticionActualizacion?: Subscription;
  private ordenSolicitadaId?: string;
  private analisisAgrupados?: OrdenTrabajoAnalisis[];
  private gruposOrden: SeccionOrden[] = [];
  private intentoDetalle = 0;
  private fallosRefresco = 0;
  private proximoRefresco = 0;
  paginaBandeja = 1;
  haySiguienteBandeja = false;
  private paginaSolicitada = 1;
  private readonly filtrosAplicados: Partial<Record<VistaBandeja, FiltrosBandejaOrdenTrabajo>> = {};
  private readonly borradores: Record<VistaBandeja, FiltrosBandejaOrdenTrabajo> = {
    general: { ...FILTROS_VACIOS },
    editables: { ...FILTROS_VACIOS },
    completadas: { ...FILTROS_VACIOS },
  };
  errorFiltros = '';
  paginaDetalle?: PaginaAnalisisOrdenTrabajo;
  resumenApertura?: OrdenTrabajoBandeja;
  mostrarDatosMuestra = false;
  datosMuestraVisitados = false;
  datosMuestraPendientes = false;
  datosMuestraGuardando = false;

  ngOnInit(): void {
    this.conteosBandejas.actualizar();
    const ordenId = this.route.snapshot.queryParamMap.get('ordenId');
    if (ordenId) {
      this.vista = 'editables';
      this.abrir({ id: ordenId });
    } else {
      this.cargar();
    }
    interval(15000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.actualizarSilenciosamente());
  }

  get ordenesVisibles(): OrdenTrabajoBandeja[] {
    if (this.vista === 'editables') return this.editables;
    if (this.vista === 'completadas') return this.completadas;
    return this.general;
  }

  get filtros(): FiltrosBandejaOrdenTrabajo {
    return this.borradores[this.vista];
  }

  get tieneFiltrosAplicados(): boolean {
    return Object.values(this.filtrosAplicados[this.vista] ?? {}).some(valor => !!valor.trim());
  }

  get esAdmin(): boolean {
    return this.auth.getCurrentUser()?.roles?.includes('ADMIN') ?? false;
  }

  get estadosFiltro(): string[] {
    if (this.vista === 'completadas') return ESTADOS_FINALIZADOS;
    return this.auth.tienePermiso('RESULTADO_REGISTRAR') ? ESTADOS_ACTIVOS : [...ESTADOS_ACTIVOS, ...ESTADOS_FINALIZADOS];
  }

  buscarOrdenes(): void {
    if (this.filtros.desde && this.filtros.hasta && this.filtros.desde > this.filtros.hasta) {
      this.errorFiltros = 'La fecha final debe ser igual o posterior a la inicial.';
      return;
    }
    this.errorFiltros = '';
    this.filtrosAplicados[this.vista] = { ...this.filtros };
    this.cargar(1);
  }

  limpiarFiltros(): void {
    this.borradores[this.vista] = { ...FILTROS_VACIOS };
    this.buscarOrdenes();
  }
  get seccionesOrden(): SeccionOrden[] {
    const analisis = this.detalle?.analisis;
    if (analisis === this.analisisAgrupados) return this.gruposOrden;
    this.analisisAgrupados = analisis;
    const grupos = new Map<string, SeccionOrden>();
    if (!analisis) return this.gruposOrden = [];
    const variasMuestras = new Set(analisis.map((x) => x.muestraId)).size > 1;
    for (const item of analisis) {
      const nombre = item.seccion?.trim() || 'Sin sección';
      const clave = `${item.muestraId}:${nombre}`;
      const titulo = item.seccion?.trim()
        ? `${variasMuestras ? item.muestraNombre + ' · ' : ''}${nombre}`
        : (variasMuestras ? item.muestraNombre : '');
      const grupo = grupos.get(clave) ?? { clave, nombre: titulo, analisis: [] };
      grupo.analisis.push(item);
      grupos.set(clave, grupo);
    }
    return this.gruposOrden = [...grupos.values()];
  }

  // NgModel programa otra comprobación al crearse. Sin identidad estable, cada
  // comprobación destruía el selector y creaba otro NgModel: un bucle NG0103.
  identificarSeccion(_: number, grupo: SeccionOrden): string {
    return grupo.clave;
  }

  identificarAnalisis(_: number, analisis: OrdenTrabajoAnalisis): string {
    return analisis.id;
  }

  identificarOrden(_: number, orden: OrdenTrabajoBandeja): string {
    return orden.id;
  }

  recargarBandeja(): void {
    this.conteosBandejas.actualizar();
    this.cargar();
  }

  cargar(pagina = this.paginaSolicitada): void {
    this.peticionBandeja?.unsubscribe();
    this.peticionActualizacion?.unsubscribe();
    this.cargando = true;
    this.paginaSolicitada = pagina;
    this.proximoRefresco = 0; this.fallosRefresco = 0; this.avisoRefresco = '';
    this.error = '';
    const vista = this.vista;
    const consulta = this.auth.tienePermiso('RESULTADO_REGISTRAR') ? vista : 'todas';
    this.peticionBandeja = this.api.bandeja(consulta, pagina, this.filtrosAplicados[vista]).pipe(timeout(25000), takeUntilDestroyed(this.destroyRef), finalize(() => {
      this.cargando = false;
      this.cdr.markForCheck();
    })).subscribe({
      next: (respuesta) => {
        this[vista] = respuesta.items;
        this.paginaBandeja = respuesta.pagina;
        this.haySiguienteBandeja = respuesta.haySiguiente;
        if (!respuesta.items.length && pagina > 1) queueMicrotask(() => {
          if (this.vista === vista && this.paginaSolicitada === pagina && !this.destroyRef.destroyed) this.cargar(pagina - 1);
        });
      },
      error: () => { this.error = 'No se pudieron consultar las órdenes. Intenta nuevamente.'; },
    });
  }
  private actualizarSilenciosamente(): void {
    if (this.documento.visibilityState === 'hidden' || Date.now() < this.proximoRefresco
      || this.cargando || this.cargandoDetalle || this.refrescando || this.tomando || this.dejando || this.tomandoAnalisis || this.liberandoAnalisis
      || this.mostrarDatosMuestra || this.datosMuestraPendientes
      || (this.modalDetalleAbierto && !this.detalle) || (!this.modalDetalleAbierto && !!this.error)) return;
    this.refrescando = true;
    const id = this.detalle?.id;
    const vista = this.vista;
    // Con el diálogo abierto solo se actualiza esa orden. Cerrado, solo la pestaña visible.
    // Evita cuatro consultas con autorización simultáneas cada ocho segundos por usuario.
    const pagina = this.paginaDetalle?.pagina ?? 1;
    const consulta: Observable<unknown> = id
      ? this.api.paginaAnalisis(id, pagina).pipe(tap(respuesta => {
        if (this.detalle?.id === id) this.aplicarDetalle(respuesta);
      }))
      : this.api.bandeja(this.auth.tienePermiso('RESULTADO_REGISTRAR') ? vista : 'todas', this.paginaBandeja, this.filtrosAplicados[vista]).pipe(tap(respuesta => {
        this[vista] = respuesta.items;
        this.haySiguienteBandeja = respuesta.haySiguiente;
      }));
    this.peticionActualizacion = consulta.pipe(timeout(20000), take(1), throwIfEmpty(), takeUntilDestroyed(this.destroyRef), finalize(() => {
      this.refrescando = false;
      this.cdr.markForCheck();
    })).subscribe({
      next: () => {
        this.fallosRefresco = 0; this.proximoRefresco = 0; this.avisoRefresco = '';
      },
      error: () => {
        this.proximoRefresco = Date.now() + Math.min(60000, 15000 * 2 ** this.fallosRefresco++);
        this.avisoRefresco = 'No pudimos actualizar el avance. Se conserva la última información; las acciones se validan nuevamente al realizarlas.';
      },
    });
  }

  cambiarVista(vista: VistaBandeja): void {
    this.vista = vista;
    this.error = '';
    this.errorFiltros = '';
    this.aviso = '';
    this.peticionActualizacion?.unsubscribe();
    this.proximoRefresco = 0;
    this.paginaBandeja = 1;
    this.haySiguienteBandeja = false;
    this.cargar(1);
  }

  abrir(orden: Pick<OrdenTrabajoBandeja, 'id'> & Partial<OrdenTrabajoBandeja>): void {
    this.mostrarDatosMuestra = false;
    this.datosMuestraVisitados = false;
    this.datosMuestraPendientes = false;
    this.resumenApertura = orden.numeroOrden ? orden as OrdenTrabajoBandeja : undefined;
    this.paginaDetalle = undefined;
    this.detalle = undefined;
    this.variantesSeleccionadas = {};
    this.abrirPagina(orden.id, 1);
  }

  cambiarPaginaAnalisis(pagina: number): void {
    if (!this.detalle || this.cargandoDetalle || pagina < 1 || (pagina - 1) * 20 >= (this.paginaDetalle?.total ?? 0)) return;
    this.abrirPagina(this.detalle.id, pagina);
  }

  private abrirPagina(id: string, pagina: number): void {
    const intento = ++this.intentoDetalle;
    this.peticionDetalle?.unsubscribe();
    this.peticionBandeja?.unsubscribe();
    this.peticionActualizacion?.unsubscribe();
    this.ordenSolicitadaId = id;
    this.modalDetalleAbierto = true;
    this.cargandoDetalle = true;
    this.error = '';
    this.errorDetalle = '';
    this.avisoRefresco = '';
    this.aviso = '';
    this.peticionDetalle = this.api.paginaAnalisis(id, pagina).pipe(
      timeout(20000), take(1), throwIfEmpty(),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        if (intento !== this.intentoDetalle) return;
        this.cargandoDetalle = false;
        this.cdr.markForCheck();
      }),
    ).subscribe({
      next: (respuesta) => {
        if (intento !== this.intentoDetalle) return;
        const detalle = respuesta.detalle;
        this.aplicarDetalle(respuesta);
        if (this.route.snapshot.queryParamMap.get('ordenId') === detalle.id
          && (detalle.estado === 'Completada' || detalle.estado === 'EnviadaAInforme')) {
          this.vista = 'completadas';
        }
        const usuarioId = this.auth.getCurrentUser()?.id;
        const yaAsignada = !!usuarioId && detalle.analistasAsignados.some((item) => item.usuarioId === usuarioId);
        this.preguntaAsignacion = (this.auth.tienePermiso('OT_TOMAR') || this.auth.tienePermiso('RESULTADO_REGISTRAR')) && !yaAsignada
          && detalle.estado !== 'Completada' && detalle.estado !== 'EnviadaAInforme';
        this.cargandoDetalle = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        if (intento !== this.intentoDetalle) return;
        this.cargandoDetalle = false;
        this.errorDetalle = error.status === 404 ? 'La orden ya no está disponible. Actualiza la bandeja.'
          : error.status === 403 ? 'Tu cuenta no tiene acceso a esta orden. Consulta con el administrador.'
          : 'No pudimos abrir la orden. Puedes reintentar o cerrar esta ventana.';
        this.cdr.markForCheck();
      },
    });
  }

  private aplicarDetalle(respuesta: PaginaAnalisisOrdenTrabajo): void {
    this.detalle = respuesta.detalle;
    this.paginaDetalle = respuesta;
    for (const item of respuesta.detalle.analisis) {
      const variantes = this.variantesDe(item);
      const previa = this.variantesSeleccionadas[item.id];
      if (previa && variantes.some(variante => variante.id === previa)) continue;
      this.variantesSeleccionadas[item.id] = variantes.find(variante => variante.id === item.formulaVersionId)?.id
        ?? (variantes.length === 1 ? variantes[0].id : '');
    }
  }

  responderAsignacion(aceptar: boolean): void {
    this.preguntaAsignacion = false;
    if (!aceptar || !this.detalle) return;
    const orden = this.detalle;
    this.tomando = true;
    this.api.tomar(orden.id).subscribe({
      next: (asignacion) => {
        if (!orden.analistasAsignados.some((item) => item.usuarioId === asignacion.usuarioId)) {
          orden.analistasAsignados = [...orden.analistasAsignados, {
            usuarioId: asignacion.usuarioId,
            nombre: asignacion.nombreAnalista,
            tomadaEn: asignacion.tomadaEn,
          }];
        }
        this.tomando = false;
        this.cerrarDetalle();
        this.vista = 'editables';
        this.aviso = `${orden.numeroOrden} está en Mis análisis. Ábrela allí para reservar el análisis específico que vas a realizar.`;
        this.conteosBandejas.actualizar();
        this.cargar(1);
      },
      error: () => {
        this.tomando = false;
        this.error = 'No se pudo agregar la orden a tu bandeja.';
        this.cdr.markForCheck();
      },
    });
  }

  reintentarDetalle(): void {
    if (this.ordenSolicitadaId) this.abrirPagina(this.ordenSolicitadaId, this.paginaDetalle?.pagina ?? 1);
  }

  cerrarDetalle(): void {
    if (this.datosMuestraGuardando) return;
    if (this.datosMuestraPendientes) {
      void this.confirmacion.confirmar({ titulo: 'Cerrar orden', mensaje: 'Hay datos de muestra sin guardar.',
        textoConfirmar: 'Descartar y cerrar' }).then(aceptar => {
          if (aceptar) { this.datosMuestraPendientes = false; this.cerrarDetalle(); this.cdr.markForCheck(); }
        });
      return;
    }
    this.intentoDetalle++;
    this.peticionDetalle?.unsubscribe();
    this.peticionActualizacion?.unsubscribe();
    this.modalDetalleAbierto = false;
    this.ordenSolicitadaId = undefined;
    this.cargandoDetalle = false;
    this.detalle = undefined;
    this.preguntaAsignacion = false;
    this.errorDetalle = '';
    this.avisoRefresco = '';
    this.resumenApertura = undefined;
    this.paginaDetalle = undefined;
    this.mostrarDatosMuestra = false;
    this.datosMuestraVisitados = false;
    if (!this.ordenesVisibles.length) this.cargar(1);
  }

  abrirDatosMuestra(): void {
    if (this.datosMuestraVisitados && !this.datosMuestraPendientes && !this.datosMuestraGuardando)
      this.editorMuestra?.ngOnChanges();
    this.datosMuestraVisitados = true; this.mostrarDatosMuestra = true;
  }
  datosMuestraGuardados(): void {
    this.datosMuestraPendientes = false;
    if (this.detalle) this.abrirPagina(this.detalle.id, this.paginaDetalle?.pagina ?? 1);
  }

  @HostListener('document:keydown.escape')
  volverDesdeDetalle(): void {
    if (!this.tomando && !this.dejando && !this.cerrando && !this.tomandoAnalisis
      && !this.liberandoAnalisis && !this.seleccionandoVariante
      && (this.modalDetalleAbierto || this.detalle)) this.cerrarDetalle();
  }

  async dejarOrden(orden: OrdenTrabajoDetalle): Promise<void> {
    if (this.dejando || !this.estaAsignado(orden)) return;
    this.errorDetalle = '';
    const reservados = orden.analisis.filter((analisis) => this.esMio(analisis));
    if (reservados.length) {
      const nombres = reservados.map((analisis) => analisis.descripcionAnalisis).join(', ');
      this.errorDetalle = `No puedes dejar la orden: tienes ${reservados.length} análisis asignado(s) (${nombres}). Libera primero los análisis pendientes desde «Mis análisis». Los completados conservan su responsable y no se pueden liberar.`;
      this.cdr.markForCheck();
      return;
    }
    const confirmado = await this.confirmacion.confirmar({
      titulo: 'Dejar orden de trabajo',
      mensaje: `¿Quieres retirar la orden ${orden.numeroOrden} de «Mis análisis»?`,
      detalle: 'La orden seguirá disponible para otros analistas y podrás volver a tomarla mientras esté abierta.',
      textoConfirmar: 'Dejar orden',
    });
    if (!confirmado || this.detalle?.id !== orden.id) return;
    this.dejando = true;
    this.api.dejar(orden.id).subscribe({
      next: () => {
        this.dejando = false;
        this.cerrarDetalle();
        this.vista = 'general';
        this.aviso = `Dejaste la orden ${orden.numeroOrden}. Permanece disponible para otros analistas.`;
        this.conteosBandejas.actualizar();
        this.cargar(1);
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.dejando = false;
        this.errorDetalle = respuesta.error?.title
          ?? 'No se pudo dejar la orden. Actualízala y revisa si conservas algún análisis asignado.';
        this.actualizarSilenciosamente();
        this.cdr.markForCheck();
      },
    });
  }

  irAMisAnalisis(): void {
    this.cerrarDetalle();
    this.cambiarVista('editables');
  }

  cantidadDisponibles(orden: OrdenTrabajoDetalle): number {
    return this.paginaDetalle?.disponibles ?? orden.analisis.filter((item) => !item.analistaAsignadoId && item.estado !== 'Completado').length;
  }

  cantidadEnCurso(orden: OrdenTrabajoDetalle): number {
    return this.paginaDetalle?.enCurso ?? orden.analisis.filter((item) => !!item.analistaAsignadoId && item.estado !== 'Completado').length;
  }

  cantidadCompletados(orden: OrdenTrabajoDetalle): number {
    return this.paginaDetalle?.completados ?? orden.analisis.filter((item) => item.estado === 'Completado').length;
  }

  async seleccionarVariante(orden: OrdenTrabajoDetalle, analisisId: string): Promise<void> {
    const formulaVersionId = this.variantesSeleccionadas[analisisId];
    if (!formulaVersionId || this.seleccionandoVariante) return;
    const analisis = orden.analisis.find(a => a.id === analisisId);
    const reiniciar = !!analisis && this.necesitaActualizarFormula(analisis);
    if (reiniciar && !await this.confirmacion.confirmar({
      titulo: 'Actualizar fórmula del borrador',
      mensaje: 'Se abrirán los campos de la versión corregida. Tendrás que ingresar nuevamente las mediciones del borrador.',
      detalle: 'Las mediciones anteriores quedan conservadas en auditoría. Los resultados completados conservan su versión original.',
      textoConfirmar: 'Actualizar y revisar campos',
    })) return;
    this.seleccionandoVariante = analisisId;
    this.error = '';
    this.api.seleccionarVariante(orden.id, analisisId, formulaVersionId, reiniciar).subscribe({
      next: (detalle) => {
        this.actualizarDetalleTrasAccion(detalle);
        this.seleccionandoVariante = undefined;
        this.abrirResultado(orden.id, analisisId);
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.seleccionandoVariante = undefined;
        this.error = respuesta.error?.title ?? 'No se pudo asignar la variante seleccionada.';
        this.cdr.markForCheck();
      },
    });
  }

  tomarAnalisis(orden: OrdenTrabajoDetalle, analisis: OrdenTrabajoAnalisis): void {
    if (this.tomandoAnalisis || this.liberandoAnalisis || analisis.analistaAsignadoId) return;
    this.tomandoAnalisis = analisis.id;
    this.error = '';
    this.errorDetalle = '';
    this.api.tomarAnalisis(orden.id, analisis.id).pipe(
      timeout(45000),
      finalize(() => { this.tomandoAnalisis = undefined; this.cdr.markForCheck(); }),
    ).subscribe({
      next: (detalle) => {
        this.actualizarDetalleTrasAccion(detalle);
        this.tomandoAnalisis = undefined;
        const reservado = detalle.analisis.find((item) => item.id === analisis.id);
        if (reservado?.tipoCaptura === 'formula' && !reservado.formulaVersionId && this.variantesDe(reservado).length > 1) {
          this.aviso = `${analisis.descripcionAnalisis} quedó reservado para ti. Elige la variante para registrar el resultado.`;
          this.recargarBandeja();
        } else {
          this.conteosBandejas.actualizar();
          this.abrirResultado(orden.id, analisis.id);
        }
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.tomandoAnalisis = undefined;
        this.error = respuesta.error?.title ?? 'No se pudo confirmar la reserva. Actualiza la orden y vuelve a intentar; si quedó reservada para ti, podrás continuar.';
        this.errorDetalle = this.error;
        this.actualizarSilenciosamente();
        this.cdr.markForCheck();
      },
    });
  }

  liberarAnalisis(orden: OrdenTrabajoDetalle, analisis: OrdenTrabajoAnalisis): void {
    if (this.tomandoAnalisis || this.liberandoAnalisis || !this.esMio(analisis)) return;
    this.liberandoAnalisis = analisis.id;
    this.error = '';
    this.api.liberarAnalisis(orden.id, analisis.id).subscribe({
      next: (detalle) => {
        this.actualizarDetalleTrasAccion(detalle);
        this.liberandoAnalisis = undefined;
        this.aviso = `${analisis.descripcionAnalisis} quedó disponible para otro analista.`;
        this.recargarBandeja();
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.liberandoAnalisis = undefined;
        this.error = respuesta.error?.title ?? 'No se pudo liberar el análisis.';
        this.cdr.markForCheck();
      },
    });
  }

  private actualizarDetalleTrasAccion(detalle: OrdenTrabajoDetalle): void {
    if (this.detalle?.id !== detalle.id) return;
    const idsVisibles = new Set(this.detalle.analisis.map(item => item.id));
    const analisis = detalle.analisis.filter(item => idsVisibles.has(item.id));
    this.detalle = { ...detalle, analisis };
    if (this.paginaDetalle) {
      this.paginaDetalle = {
        detalle: this.detalle,
        pagina: this.paginaDetalle.pagina,
        total: detalle.analisis.length,
        disponibles: detalle.analisis.filter(item => !item.analistaAsignadoId && item.estado !== 'Completado').length,
        enCurso: detalle.analisis.filter(item => !!item.analistaAsignadoId && item.estado !== 'Completado').length,
        completados: detalle.analisis.filter(item => item.estado === 'Completado').length,
      };
    }
  }

  nombresAnalistas(orden: OrdenTrabajoBandeja): string {
    return orden.analistasAsignados.length
      ? orden.analistasAsignados.map((item) => item.nombre).join(', ')
      : 'Disponible';
  }

  estaAsignado(orden: OrdenTrabajoDetalle): boolean {
    const usuarioId = this.auth.getCurrentUser()?.id;
    return !!usuarioId && orden.analistasAsignados.some((item) => item.usuarioId === usuarioId);
  }

  esMio(analisis: OrdenTrabajoAnalisis): boolean {
    return !!analisis.analistaAsignadoId
      && analisis.analistaAsignadoId === this.auth.getCurrentUser()?.id;
  }

  puedeCorregirResultado(orden: OrdenTrabajoDetalle, analisis: OrdenTrabajoAnalisis): boolean {
    return analisis.estado === 'Completado'
      && orden.estado !== 'EnviadaAInforme'
      && (this.esMio(analisis) || this.auth.tienePermiso('RESULTADO_CORREGIR'));
  }

  abrirResultado(ordenId: string, analisisId: string): void {
    void this.router.navigate(['/registro-resultados', ordenId, analisisId]);
  }

  responsable(analisis: OrdenTrabajoAnalisis): string {
    const nombre = analisis.analistaAsignadoNombre?.trim()
      || (this.esMio(analisis) ? this.auth.getCurrentUser()?.nombre : null)
      || 'Analista';
    return analisis.analistaAsignadoRol ? `${nombre} · ${analisis.analistaAsignadoRol}` : nombre;
  }

  estaOcupadoPorOtro(analisis: OrdenTrabajoAnalisis): boolean {
    return !!analisis.analistaAsignadoId && !this.esMio(analisis);
  }

  puedeCerrar(orden: OrdenTrabajoDetalle): boolean {
    return orden.estado === 'Completada'
      && this.estaAsignado(orden)
      && this.auth.tienePermiso('OT_CERRAR');
  }

  enviarAInforme(): void {
    if (!this.detalle || !this.puedeCerrar(this.detalle) || this.cerrando || this.datosMuestraPendientes) return;
    this.cerrando = true;
    this.error = '';
    this.api.enviarAInforme(this.detalle.id).subscribe({
      next: (detalle) => {
        this.actualizarDetalleTrasAccion(detalle);
        this.cerrando = false;
        this.aviso = `${detalle.numeroOrden} quedó lista para elaborar el informe.`;
        this.recargarBandeja();
      },
      error: (respuesta) => {
        this.cerrando = false;
        this.error = respuesta.status === 409
          ? 'La orden todavía conserva análisis pendientes.'
          : 'No se pudo cerrar técnicamente la orden.';
        this.cdr.markForCheck();
      },
    });
  }

  estadoLegible(estado: string): string {
    if (estado === 'EnviadaAInforme') return 'Enviada a informe';
    return estado
      .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replaceAll('_', ' ')
      .toLowerCase()
      .replace(/^./, (letra) => letra.toUpperCase());
  }

  descripcionCaptura(analisis: OrdenTrabajoDetalle['analisis'][number]): string {
    const variantes = this.variantesDe(analisis);
    if (analisis.formulaVersionId) {
      return variantes.find((item) => item.id === analisis.formulaVersionId)?.resumen
        ?? `Cálculo con fórmula${analisis.formulaVersion ? ` · V${analisis.formulaVersion}` : ''}`;
    }
    if (analisis.formulaVersion) return `Cálculo con fórmula · V${analisis.formulaVersion}`;
    if (variantes.length === 1) {
      return `${variantes[0].resumen} · asignación automática`;
    }
    return analisis.tipoCaptura === 'formula'
      ? variantes.length > 0 ? `${variantes.length} variantes disponibles` : 'Sin variante activa'
      : 'Valor directo registrado por el analista';
  }

  variantesDe(analisis: OrdenTrabajoDetalle['analisis'][number]) {
    return analisis.variantesFormula ?? [];
  }

  detalleVarianteElegida(analisis: OrdenTrabajoDetalle['analisis'][number]) {
    return this.variantesDe(analisis).find(v => v.id === this.variantesSeleccionadas[analisis.id]);
  }

  necesitaActualizarFormula(analisis: OrdenTrabajoDetalle['analisis'][number]): boolean {
    return analisis.tipoCaptura === 'formula' && !!analisis.formulaVersionId && !analisis.tieneFormulaCotizada
      && analisis.estado !== 'Completado' && this.variantesDe(analisis).length > 0
      && !this.variantesDe(analisis).some((variante) => variante.id === analisis.formulaVersionId);
  }

  resultadoVisible(analisis: OrdenTrabajoDetalle['analisis'][number]): string | null {
    if (!analisis.valorResultado) return null;
    return `${analisis.valorResultado}${analisis.unidadResultado ? ` ${analisis.unidadResultado}` : ''}`;
  }
}
