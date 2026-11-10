import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { OrdenTrabajoBandeja, OrdenTrabajoDetalle } from '../../core/models/orden-trabajo.model';
import { AuthService } from '../../core/services/auth.service';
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
  readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  vista: VistaBandeja = 'general';
  general: OrdenTrabajoBandeja[] = [];
  editables: OrdenTrabajoBandeja[] = [];
  completadas: OrdenTrabajoBandeja[] = [];
  detalle?: OrdenTrabajoDetalle;
  cargando = false;
  cargandoDetalle = false;
  tomando = false;
  cerrando = false;
  preguntaAsignacion = false;
  error = '';
  aviso = '';
  variantesSeleccionadas: Record<string, string> = {};
  seleccionandoVariante?: string;

  ngOnInit(): void { this.cargar(); }

  get ordenesVisibles(): OrdenTrabajoBandeja[] {
    if (this.vista === 'editables') return this.editables;
    if (this.vista === 'completadas') return this.completadas;
    return this.general;
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    forkJoin({
      general: this.api.listarGeneral(),
      editables: this.api.listarPersonal('editables'),
      completadas: this.api.listarPersonal('completadas'),
    }).subscribe({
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

  cambiarVista(vista: VistaBandeja): void {
    this.vista = vista;
    this.error = '';
    this.aviso = '';
  }

  abrir(orden: OrdenTrabajoBandeja): void {
    this.cargandoDetalle = true;
    this.error = '';
    this.aviso = '';
    this.api.obtener(orden.id).subscribe({
      next: (detalle) => {
        this.detalle = detalle;
        this.variantesSeleccionadas = Object.fromEntries(
          detalle.analisis.map((item) => [item.id, item.formulaVersionId ?? '']),
        );
        const usuarioId = this.auth.getCurrentUser()?.id;
        const yaAsignada = !!usuarioId && detalle.analistasAsignados.some((item) => item.usuarioId === usuarioId);
        this.preguntaAsignacion = !yaAsignada && detalle.estado !== 'EnviadaAInforme';
        this.cargandoDetalle = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.cargandoDetalle = false;
        this.error = 'No se pudo abrir la orden seleccionada.';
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
        this.aviso = `${orden.numeroOrden} se agregó a tu bandeja.`;
        this.cargar();
      },
      error: () => {
        this.tomando = false;
        this.error = 'No se pudo agregar la orden a tu bandeja.';
        this.cdr.markForCheck();
      },
    });
  }

  cerrarDetalle(): void {
    this.detalle = undefined;
    this.preguntaAsignacion = false;
  }

  seleccionarVariante(orden: OrdenTrabajoDetalle, analisisId: string): void {
    const formulaVersionId = this.variantesSeleccionadas[analisisId];
    if (!formulaVersionId || this.seleccionandoVariante) return;
    this.seleccionandoVariante = analisisId;
    this.error = '';
    this.api.seleccionarVariante(orden.id, analisisId, formulaVersionId).subscribe({
      next: (detalle) => {
        this.detalle = detalle;
        this.seleccionandoVariante = undefined;
        this.aviso = 'Variante asignada al análisis. Ya puedes registrar el resultado.';
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.seleccionandoVariante = undefined;
        this.error = respuesta.error?.title ?? 'No se pudo asignar la variante seleccionada.';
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

  resultadoVisible(analisis: OrdenTrabajoDetalle['analisis'][number]): string | null {
    if (!analisis.valorResultado) return null;
    return `${analisis.valorResultado}${analisis.unidadResultado ? ` ${analisis.unidadResultado}` : ''}`;
  }
}
