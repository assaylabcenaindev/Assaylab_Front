import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin, interval, of, Subscription, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { OrdenTrabajoAnalisis, OrdenTrabajoBandeja, OrdenTrabajoDetalle } from '../../core/models/orden-trabajo.model';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import { OrdenesTrabajoService } from '../../core/services/ordenes-trabajo.service';

type VistaBandeja = 'general' | 'editables' | 'completadas';

@Component({
  selector: 'app-bandejas',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './bandejas.component.html',
  styleUrl: './bandejas.component.css',
})
export class BandejasComponent implements OnInit {
  private readonly api = inject(OrdenesTrabajoService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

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

  ngOnInit(): void {
    this.cargar();
    const ordenId = this.route.snapshot.queryParamMap.get('ordenId');
    if (ordenId) {
      this.vista = 'editables';
      this.abrir({ id: ordenId });
    }
    interval(8000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.actualizarSilenciosamente());
  }

  get ordenesVisibles(): OrdenTrabajoBandeja[] {
    if (this.vista === 'editables') return this.editables;
    if (this.vista === 'completadas') return this.completadas;
    return this.general;
  }
  get seccionesOrden(): Array<{ nombre: string; analisis: OrdenTrabajoAnalisis[] }> {
    const grupos = new Map<string, { nombre: string; analisis: OrdenTrabajoAnalisis[] }>();
    const analisis = this.detalle?.analisis ?? [];
    const variasMuestras = new Set(analisis.map((x) => x.muestraId)).size > 1;
    for (const item of analisis) {
      const nombre = item.seccion?.trim() || 'Sin sección';
      const clave = `${item.muestraId}:${nombre}`;
      const titulo = item.seccion?.trim()
        ? `${variasMuestras ? item.muestraNombre + ' · ' : ''}${nombre}`
        : (variasMuestras ? item.muestraNombre : '');
      const grupo = grupos.get(clave) ?? { nombre: titulo, analisis: [] };
      grupo.analisis.push(item);
      grupos.set(clave, grupo);
    }
    return [...grupos.values()];
  }

  cargar(): void {
    this.peticionBandeja?.unsubscribe();
    this.peticionActualizacion?.unsubscribe();
    this.cargando = true;
    this.error = '';
    this.peticionBandeja = forkJoin({
      general: this.api.listarGeneral(),
      editables: this.api.listarPersonal('editables'),
      completadas: this.api.listarPersonal('completadas'),
    }).pipe(timeout(25000), takeUntilDestroyed(this.destroyRef), finalize(() => {
      this.cargando = false;
      this.cdr.markForCheck();
    })).subscribe({
      next: ({ general, editables, completadas }) => {
        this.general = general;
        this.editables = editables;
        this.completadas = completadas;
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargando = false;
        this.error = 'No se pudieron consultar las órdenes. Intenta nuevamente.';
        this.cdr.markForCheck();
      },
    });
  }

  private actualizarSilenciosamente(): void {
    if (this.cargando || this.cargandoDetalle || this.refrescando || this.tomando || this.dejando || this.tomandoAnalisis || this.liberandoAnalisis) return;
    this.refrescando = true;
    this.peticionActualizacion = forkJoin({
      general: this.api.listarGeneral(),
      editables: this.api.listarPersonal('editables'),
      completadas: this.api.listarPersonal('completadas'),
      detalle: this.detalle ? this.api.obtener(this.detalle.id) : of(undefined),
    }).pipe(timeout(25000), takeUntilDestroyed(this.destroyRef), finalize(() => {
      this.refrescando = false;
      this.cdr.markForCheck();
    })).subscribe({
      next: ({ general, editables, completadas, detalle }) => {
        this.general = general;
        this.editables = editables;
        this.completadas = completadas;
        if (detalle && this.detalle?.id === detalle.id) this.detalle = detalle;
        this.refrescando = false;
        this.cdr.markForCheck();
      },
      error: () => { this.refrescando = false; },
    });
  }

  cambiarVista(vista: VistaBandeja): void {
    this.vista = vista;
    this.error = '';
    this.aviso = '';
  }

  abrir(orden: Pick<OrdenTrabajoBandeja, 'id'>): void {
    this.peticionDetalle?.unsubscribe();
    this.peticionActualizacion?.unsubscribe();
    this.ordenSolicitadaId = orden.id;
    this.modalDetalleAbierto = true;
    this.detalle = undefined;
    this.cargandoDetalle = true;
    this.error = '';
    this.errorDetalle = '';
    this.aviso = '';
    this.peticionDetalle = this.api.obtener(orden.id).pipe(
      timeout(25000),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.cargandoDetalle = false;
        this.cdr.markForCheck();
      }),
    ).subscribe({
      next: (detalle) => {
        this.detalle = detalle;
        if (this.route.snapshot.queryParamMap.get('ordenId') === detalle.id
          && (detalle.estado === 'Completada' || detalle.estado === 'EnviadaAInforme')) {
          this.vista = 'completadas';
        }
        this.variantesSeleccionadas = Object.fromEntries(
          detalle.analisis.map((item) => [item.id,
            item.formulaVersionId && this.variantesDe(item).some((variante) => variante.id === item.formulaVersionId)
              ? item.formulaVersionId : this.variantesDe(item).length === 1 ? this.variantesDe(item)[0].id : '']),
        );
        const usuarioId = this.auth.getCurrentUser()?.id;
        const yaAsignada = !!usuarioId && detalle.analistasAsignados.some((item) => item.usuarioId === usuarioId);
        this.preguntaAsignacion = !yaAsignada
          && detalle.estado !== 'Completada' && detalle.estado !== 'EnviadaAInforme';
        this.cargandoDetalle = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoDetalle = false;
        this.errorDetalle = 'No se pudo abrir la orden. La conexión tardó demasiado o no está disponible. Puedes reintentar o cerrar esta ventana.';
        this.cdr.markForCheck();
      },
    });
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
        this.cargar();
      },
      error: () => {
        this.tomando = false;
        this.error = 'No se pudo agregar la orden a tu bandeja.';
        this.cdr.markForCheck();
      },
    });
  }

  reintentarDetalle(): void {
    if (this.ordenSolicitadaId) this.abrir({ id: this.ordenSolicitadaId });
  }

  cerrarDetalle(): void {
    this.peticionDetalle?.unsubscribe();
    this.peticionActualizacion?.unsubscribe();
    this.modalDetalleAbierto = false;
    this.ordenSolicitadaId = undefined;
    this.cargandoDetalle = false;
    this.detalle = undefined;
    this.preguntaAsignacion = false;
    this.errorDetalle = '';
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
        this.cargar();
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
    return orden.analisis.filter((item) => !item.analistaAsignadoId && item.estado !== 'Completado').length;
  }

  cantidadEnCurso(orden: OrdenTrabajoDetalle): number {
    return orden.analisis.filter((item) => !!item.analistaAsignadoId && item.estado !== 'Completado').length;
  }

  cantidadCompletados(orden: OrdenTrabajoDetalle): number {
    return orden.analisis.filter((item) => item.estado === 'Completado').length;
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
        this.detalle = detalle;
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
        this.detalle = detalle;
        this.tomandoAnalisis = undefined;
        const reservado = detalle.analisis.find((item) => item.id === analisis.id);
        if (reservado?.tipoCaptura === 'formula' && !reservado.formulaVersionId && this.variantesDe(reservado).length > 1) {
          this.aviso = `${analisis.descripcionAnalisis} quedó reservado para ti. Elige la variante para registrar el resultado.`;
          this.cargar();
        } else {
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
        this.detalle = detalle;
        this.liberandoAnalisis = undefined;
        this.aviso = `${analisis.descripcionAnalisis} quedó disponible para otro analista.`;
        this.cargar();
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.liberandoAnalisis = undefined;
        this.error = respuesta.error?.title ?? 'No se pudo liberar el análisis.';
        this.cdr.markForCheck();
      },
    });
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
    if (!this.detalle || !this.puedeCerrar(this.detalle) || this.cerrando) return;
    this.cerrando = true;
    this.error = '';
    this.api.enviarAInforme(this.detalle.id).subscribe({
      next: (detalle) => {
        this.detalle = detalle;
        this.cerrando = false;
        this.aviso = `${detalle.numeroOrden} quedó lista para elaborar el informe.`;
        this.cargar();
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

  necesitaActualizarFormula(analisis: OrdenTrabajoDetalle['analisis'][number]): boolean {
    return analisis.tipoCaptura === 'formula' && !!analisis.formulaVersionId
      && analisis.estado !== 'Completado' && this.variantesDe(analisis).length > 0
      && !this.variantesDe(analisis).some((variante) => variante.id === analisis.formulaVersionId);
  }

  resultadoVisible(analisis: OrdenTrabajoDetalle['analisis'][number]): string | null {
    if (!analisis.valorResultado) return null;
    return `${analisis.valorResultado}${analisis.unidadResultado ? ` ${analisis.unidadResultado}` : ''}`;
  }
}
