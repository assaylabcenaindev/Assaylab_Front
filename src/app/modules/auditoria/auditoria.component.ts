import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { finalize, Subscription, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  EventoAuditoria,
  FiltrosAuditoria,
  OpcionesAuditoria,
  CursorAuditoria,
  PaginaEventosAuditoria,
  ResumenAuditoria,
  TEMAS_AUDITORIA,
  MODULOS_AUDITORIA,
  OPERACIONES_AUDITORIA,
  CambioCampoAuditoria,
} from '../../core/models/auditoria.model';
import { AuditoriaService } from '../../core/services/auditoria.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { DialogoAccesibleDirective } from '../../shared/directives/dialogo-accesible.directive';
import { FechaAppPipe } from '../../shared/fecha-app.pipe';
import { FechaInputComponent } from '../../shared/fecha-input.component';

const FILTROS_INICIALES: FiltrosAuditoria = {
  pagina: 1,
  porPagina: 20,
  busqueda: '',
  usuario: '',
  accion: '',
  entidad: '',
  entidadId: '',
  numeroOrden: '',
  resultado: '',
  rol: '',
  tema: '',
  correlacion: '',
  desde: '',
  hasta: '',
  modulo: '',
  operacion: '',
  tipoRegistro: '',
  desfaseMinutos: -300,
};

@Component({
  selector: 'app-auditoria',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DialogoAccesibleDirective, FechaAppPipe, FechaInputComponent],
  templateUrl: './auditoria.component.html',
  styleUrls: ['./auditoria.component.css', './auditoria.detalles.css'],
})
export class AuditoriaComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auditoria = inject(AuditoriaService);
  private readonly feedback = inject(FeedbackService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private lectura?: Subscription;
  private metricas?: Subscription;
  private lecturaDetalle?: Subscription;
  private filtrosAplicados = FILTROS_INICIALES;
  private paginaSolicitada = 1;
  private cursores: (CursorAuditoria | undefined)[] = [undefined];
  private opcionesCargadas = false;
  cargandoOpciones = false;
  errorOpciones = false;
  errorDetalle = '';
  cargandoDetalle = false;

  readonly formulario = this.fb.nonNullable.group({ ...FILTROS_INICIALES });
  opciones: OpcionesAuditoria = { usuarios: [], acciones: [], entidades: [], roles: [], temas: TEMAS_AUDITORIA };
  readonly modulosPredeterminados = MODULOS_AUDITORIA;
  readonly operacionesPredeterminadas = OPERACIONES_AUDITORIA;
  readonly tiposRegistro = [
    { codigo: '', nombre: 'Todo el historial', descripcion: 'Acciones del proceso y cambios de datos' },
    { codigo: 'accion', nombre: 'Acciones del proceso', descripcion: 'Envíos, accesos, autorizaciones, registros y otros pasos' },
    { codigo: 'cambio', nombre: 'Cambios de datos', descripcion: 'Creación, modificación y eliminación de registros' },
  ];
  limiteCambios = 50;
  readonly zonaHoraria = '-0500';
  pagina: PaginaEventosAuditoria | null = null;
  numeroPagina = 1;
  resumen?: ResumenAuditoria;
  cargando = true;
  exportando = false;
  error = '';
  detalle: EventoAuditoria | null = null;
  filtrosAvanzados = false;

  ngOnInit(): void {
    this.buscar();
    this.cargarOpciones();
  }

  buscar(): void {
    const fechas = this.formulario.getRawValue();
    if (fechas.desde && fechas.hasta && fechas.desde > fechas.hasta) {
      this.error = 'La fecha inicial no puede ser posterior a la final.';
      return;
    }
    this.cerrarDetalle();
    this.filtrosAplicados = this.filtros();
    this.cursores = [undefined];
    this.pagina = null;
    this.numeroPagina = 1;
    this.resumen = undefined;
    this.metricas?.unsubscribe();
    this.consultar(1);
  }

  limpiar(): void {
    this.formulario.reset({ ...FILTROS_INICIALES });
    this.filtrosAvanzados = false;
    this.buscar();
  }

  cambiarPagina(pagina: number): void {
    if (this.cargando || !this.pagina || pagina < 1) return;
    if (pagina === this.numeroPagina + 1 && this.pagina.siguiente) {
      this.cursores[pagina - 1] = this.pagina.siguiente;
    }
    if (pagina > this.cursores.length) return;
    this.consultar(pagina);
  }

  alternarFiltros(): void {
    this.filtrosAvanzados = !this.filtrosAvanzados;
    if (this.filtrosAvanzados) this.cargarOpciones();
  }

  cargarOpciones(): void {
    if (this.opcionesCargadas || this.cargandoOpciones) return;
    this.cargandoOpciones = true;
    this.errorOpciones = false;
    this.auditoria.opciones().pipe(timeout(15000), takeUntilDestroyed(this.destroyRef), finalize(() => {
      this.cargandoOpciones = false;
      this.cdr.markForCheck();
    })).subscribe({
      next: (opciones) => {
        this.opciones = { ...opciones, temas: opciones.temas?.length ? opciones.temas : TEMAS_AUDITORIA };
        this.opcionesCargadas = true;
      },
      error: () => { this.errorOpciones = true; },
    });
  }

  exportar(): void {
    if (this.exportando || this.filtrosSinAplicar) return;
    this.exportando = true;
    this.auditoria.exportar(this.filtrosAplicados).pipe(timeout(60000), takeUntilDestroyed(this.destroyRef), finalize(() => {
      this.exportando = false;
      this.cdr.markForCheck();
    })).subscribe({
      next: (archivo) => {
        const url = URL.createObjectURL(archivo);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = `auditoria-assaylab-${new Date().toISOString().slice(0, 10)}.csv`;
        enlace.click();
        URL.revokeObjectURL(url);
        this.feedback.success('El archivo conserva los filtros aplicados.', 'Auditoría exportada');
      },
      error: () => this.feedback.error('No se pudo exportar la auditoría.', 'Exportación de auditoría'),
    });
  }

  abrirDetalle(evento: EventoAuditoria): void {
    this.lecturaDetalle?.unsubscribe();
    this.detalle = evento;
    this.errorDetalle = '';
    this.cargandoDetalle = true;
    this.limiteCambios = 50;
    this.lecturaDetalle = this.auditoria.detalle(evento.id).pipe(timeout(15000),
      takeUntilDestroyed(this.destroyRef), finalize(() => {
        this.cargandoDetalle = false;
        this.cdr.markForCheck();
      })).subscribe({
      next: (detalle) => { this.detalle = detalle; this.cdr.markForCheck(); },
      error: () => { this.errorDetalle = 'No pudimos cargar los cambios de este evento.'; },
    });
  }

  cerrarDetalle(): void {
    this.lecturaDetalle?.unsubscribe();
    this.detalle = null;
  }

  identificarEvento(_: number, evento: EventoAuditoria): string { return evento.id; }
  etiqueta(valor?: string | null): string { return (valor || 'No registrado').replaceAll('_', ' '); }
  etiquetaRoles(valor?: string | null): string {
    return valor ? valor.split(',').map(x => x.trim().replace(/^ROL_/, '').replaceAll('_', ' ')).join(', ') : 'No registrados';
  }
  nombreAccion(evento: EventoAuditoria): string { return evento.accionEtiqueta || this.etiqueta(evento.accion); }
  nombreModulo(evento: EventoAuditoria): string { return evento.moduloEtiqueta || evento.temaEtiqueta; }
  nombreEntidad(evento: EventoAuditoria): string {
    return evento.entidadEtiqueta || evento.tipoEntidad.replace(/([a-záéíóúñ])([A-ZÁÉÍÓÚÑ])/g, '$1 $2');
  }
  get modulos() { return this.opciones.modulos?.length ? this.opciones.modulos : this.modulosPredeterminados; }
  get operaciones() { return this.opciones.operaciones?.length ? this.opciones.operaciones : this.operacionesPredeterminadas; }
  get filtrosSinAplicar(): boolean { return JSON.stringify(this.filtros()) !== JSON.stringify(this.filtrosAplicados); }
  get tipoRegistroAplicado(): string { return this.filtrosAplicados.tipoRegistro; }
  get filtrosActivos(): { clave: keyof FiltrosAuditoria; nombre: string; valor: string }[] {
    const etiquetas: Partial<Record<keyof FiltrosAuditoria, string>> = {
      usuario: 'Persona', modulo: 'Módulo', operacion: 'Operación', rol: 'Rol registrado', busqueda: 'Texto',
      desde: 'Desde', hasta: 'Hasta', numeroOrden: 'Orden o informe', accion: 'Acción exacta',
      entidad: 'Tipo de registro', entidadId: 'ID del registro', correlacion: 'Correlación', resultado: 'Resultado',
      tema: 'Ámbito legado',
    };
    return Object.entries(etiquetas).filter(([clave]) => !!this.filtrosAplicados[clave as keyof FiltrosAuditoria])
      .map(([clave, nombre]) => {
        const valor = String(this.filtrosAplicados[clave as keyof FiltrosAuditoria]);
        const opciones = clave === 'modulo' ? this.modulos : clave === 'operacion' ? this.operaciones : [];
        return { clave: clave as keyof FiltrosAuditoria, nombre: nombre!, valor:
          opciones.find(x => x.codigo === valor)?.nombre ?? (clave === 'resultado' ? valor === 'OK' ? 'Exitoso' : 'Rechazado' : this.etiqueta(valor)) };
      });
  }

  seleccionarTipo(tipo: string): void {
    this.formulario.controls.tipoRegistro.setValue(tipo);
    this.buscar();
  }

  quitarFiltro(clave: keyof FiltrosAuditoria): void {
    this.formulario.patchValue({ [clave]: '' });
    this.buscar();
  }

  get cambiosVisibles(): CambioCampoAuditoria[] { return (this.detalle?.cambios || []).slice(0, this.limiteCambios); }
  mostrarMasCambios(): void { this.limiteCambios += 50; }
  valorCambio(valor: string | null, registrado: boolean): string {
    if (!registrado) return 'No registrado en este evento';
    if (valor === null) return 'Sin valor';
    if (valor === 'true') return 'Sí';
    if (valor === 'false') return 'No';
    return valor;
  }
  nombreTipoCambio(tipo: string): string {
    return ({ registro: 'Dato registrado', modificacion: 'Valor modificado', eliminacion: 'Valor previo a la eliminación',
      sin_anterior: 'Sin estado anterior registrado', sin_posterior: 'Sin estado posterior registrado' } as Record<string, string>)[tipo] || 'Cambio registrado';
  }

  verOperacionCompleta(): void {
    const correlacion = this.detalle?.idCorrelacion;
    if (!correlacion) return;
    this.formulario.reset({ ...FILTROS_INICIALES, correlacion });
    this.buscar();
  }

  jsonLegible(valor?: string | null): string {
    if (!valor) return 'Sin información registrada';
    try { return JSON.stringify(JSON.parse(valor), null, 2); } catch { return valor; }
  }

  rastreo(evento: EventoAuditoria): string {
    return evento.idCorrelacion || evento.id.slice(0, 8).toUpperCase();
  }

  reintentar(): void { this.consultar(this.paginaSolicitada); }

  private consultar(numero: number): void {
    this.lectura?.unsubscribe();
    this.paginaSolicitada = numero;
    this.cargando = true;
    this.error = '';
    this.lectura = this.auditoria.consultar(this.filtrosAplicados, this.cursores[numero - 1])
      .pipe(timeout(15000), takeUntilDestroyed(this.destroyRef), finalize(() => {
        this.cargando = false;
        this.cdr.markForCheck();
      })).subscribe({
      next: (pagina) => {
        this.pagina = pagina;
        this.numeroPagina = numero;
        if (numero === 1 && !this.resumen) this.cargarResumen();
      },
      error: (respuesta) => this.mostrarError(respuesta),
    });
  }

  private cargarResumen(): void {
    this.metricas?.unsubscribe();
    this.metricas = this.auditoria.resumen(this.filtrosAplicados).pipe(timeout(15000),
      takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resumen) => { this.resumen = resumen; this.cdr.markForCheck(); },
      error: () => { this.resumen = undefined; this.cdr.markForCheck(); },
    });
  }

  private filtros(): FiltrosAuditoria {
    return this.formulario.getRawValue() as FiltrosAuditoria;
  }

  private mostrarError(respuesta: any, predeterminado = 'No se pudo consultar la trazabilidad.'): void {
    this.error = respuesta?.error?.detail ?? respuesta?.error?.title ?? predeterminado;
    this.feedback.error(this.error, 'Consulta de auditoría');
  }
}
