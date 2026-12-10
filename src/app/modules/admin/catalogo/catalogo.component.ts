import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Subscription, timeout } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmacionDobleComponent } from '../../../shared/components/confirmacion-doble/confirmacion-doble.component';

export interface AnalisisCatalogo { id: string; codigo: string; nombre: string; precioVigente?: number | null; activo: boolean; }
export interface FilaListaAnalisis { fila: number; codigoVisible: string; codigo: string; nombre: string; precioSinIva: number | null; observaciones: string[]; }
export interface VistaListaAnalisis { sha256: string; total: number; conPrecioPositivo: number; sinPrecio: number; precioCero: number; filas: FilaListaAnalisis[]; }
export interface ResultadoImportacion { listaId: string; filas: number; analisisNuevos: number; preciosCargados: number; sinPrecio: number; yaExistia: boolean; }
export interface ListaPrecio { id: string; nombre: string; vigenteDesde: string; vigenteHasta?: string | null; activa: boolean; cantidadPrecios: number; }

@Component({ selector: 'app-catalogo', standalone: true, imports: [CommonModule, ReactiveFormsModule, ConfirmacionDobleComponent], templateUrl: './catalogo.component.html', styleUrl: './catalogo.component.css' })
export class CatalogoComponent implements OnInit {
  private readonly http = inject(HttpClient); private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService); private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private lectura?: Subscription;
  total = 0; valorTotalFiltrado = 0; listaActiva?: ListaPrecio;
  readonly analisisForm = this.fb.nonNullable.group({ codigo: ['', Validators.required], descripcion: ['', Validators.required], valorUnitarioSinIva: [0, [Validators.required, Validators.min(0), Validators.pattern(/^(?:\d+(?:\.\d*)?|\.\d+)$/)]] });
  readonly edicionForm = this.fb.nonNullable.group({ codigo: ['', Validators.required], descripcion: ['', Validators.required], valorUnitarioSinIva: [0, [Validators.required, Validators.min(0), Validators.pattern(/^(?:\d+(?:\.\d*)?|\.\d+)$/)]] });
  pestana: 'lista' | 'crear' | 'importar' = 'lista'; analisis: AnalisisCatalogo[] = [];
  archivoLista: File | null = null; vistaLista: VistaListaAnalisis | null = null; editarId: string | null = null; panelEdicionAbierto = false; confirmarEdicion = false;
  retiroSeleccionado: AnalisisCatalogo | null = null;
  filtroCodigo = ''; filtroNombre = ''; precioMinimo: number | null = null; precioMaximo: number | null = null;
  pagina = 1; readonly porPagina = 20; cargando = true; guardando = false; error = ''; aviso = '';
  ngOnInit(): void { this.cargar(); }

  cargar(pagina = this.pagina): void {
    this.lectura?.unsubscribe();
    this.cargando = true;
    this.error = '';
    const params: Record<string, string | number> = { pagina, filtro: this.filtroCodigo, nombre: this.filtroNombre };
    if (this.precioMinimo !== null) params['minimo'] = String(this.precioMinimo).replace(',', '.');
    if (this.precioMaximo !== null) params['maximo'] = String(this.precioMaximo).replace(',', '.');
    this.lectura = this.http.get<{ items: AnalisisCatalogo[]; total: number; valorTotal: number }>('/api/v1/catalogo/analisis/pagina', { params })
      .pipe(timeout(15000), takeUntilDestroyed(this.destroyRef), finalize(() => {
        this.cargando = false;
        this.cdr.markForCheck();
      })).subscribe({
        next: datos => {
          this.analisis = datos.items;
          this.total = datos.total;
          this.valorTotalFiltrado = datos.valorTotal;
          this.pagina = pagina;
          if (pagina > this.totalPaginas) queueMicrotask(() => {
            if (!this.destroyRef.destroyed && this.pagina === pagina) this.cargar(this.totalPaginas);
          });
          if (pagina === 1) this.cargarListaActiva();
        },
        error: () => { this.error = 'No se pudo cargar el catálogo.'; },
      });
  }

  private cargarListaActiva(): void {
    this.http.get<ListaPrecio | null>('/api/v1/catalogo/listas-precio/activa')
      .pipe(timeout(15000), takeUntilDestroyed(this.destroyRef)).subscribe({
        next: lista => { this.listaActiva = lista ?? undefined; this.cdr.markForCheck(); },
        error: () => { this.listaActiva = undefined; this.cdr.markForCheck(); },
      });
  }

  guardarAnalisis(): void {
    if (this.analisisForm.invalid) { this.analisisForm.markAllAsTouched(); return; }
    this.guardando = true; this.error = ''; const cuerpo = this.analisisForm.getRawValue();
    cuerpo.valorUnitarioSinIva = Number(String(cuerpo.valorUnitarioSinIva).replace(',', '.'));
    this.http.post('/api/v1/catalogo/analisis-basico', cuerpo).subscribe({ next: () => { this.aviso = 'Análisis agregado a la Lista AssayLab.'; this.analisisForm.reset({ codigo: '', descripcion: '', valorUnitarioSinIva: 0 }); this.guardando = false; this.pestana = 'lista'; this.cargar(); }, error: respuesta => { this.error = respuesta.status === 409 ? 'Ese código ya pertenece a otro análisis.' : respuesta.error?.title ?? 'No se pudo guardar el análisis.'; this.guardando = false; this.cdr.markForCheck(); } });
  }
  abrirEdicion(item: AnalisisCatalogo): void { this.editarId = item.id; this.edicionForm.setValue({ codigo: item.codigo, descripcion: item.nombre, valorUnitarioSinIva: item.precioVigente ?? 0 }); this.confirmarEdicion = false; this.panelEdicionAbierto = true; }
  solicitarConfirmacionEdicion(): void { if (this.edicionForm.invalid) { this.edicionForm.markAllAsTouched(); return; } this.confirmarEdicion = true; }
  guardarEdicion(): void { if (!this.editarId || this.edicionForm.invalid) return; this.guardando = true; this.error = ''; const cuerpo = this.edicionForm.getRawValue(); cuerpo.valorUnitarioSinIva = Number(String(cuerpo.valorUnitarioSinIva).replace(',', '.')); this.http.put(`/api/v1/catalogo/analisis-basico/${this.editarId}`, cuerpo).subscribe({ next: () => { this.aviso = 'Cambio guardado para procesos futuros. Los históricos conservaron sus datos originales.'; this.cerrarEdicion(); this.guardando = false; this.cargar(); }, error: respuesta => { this.error = respuesta.status === 409 ? 'Ese código ya pertenece a otro análisis.' : respuesta.error?.title ?? 'No se pudo actualizar el análisis.'; this.guardando = false; this.confirmarEdicion = false; this.cdr.markForCheck(); } }); }
  cerrarEdicion(): void { this.editarId = null; this.panelEdicionAbierto = false; this.confirmarEdicion = false; this.edicionForm.reset({ codigo: '', descripcion: '', valorUnitarioSinIva: 0 }); }
  solicitarRetiro(item: AnalisisCatalogo): void { this.retiroSeleccionado = item; this.error = ''; }
  cancelarRetiro(): void { if (!this.guardando) this.retiroSeleccionado = null; }
  confirmarRetiro(): void {
    if (!this.retiroSeleccionado || this.guardando) return;
    const id = this.retiroSeleccionado.id;
    this.guardando = true;
    this.http.delete(`/api/v1/catalogo/analisis-basico/${id}`).subscribe({
      next: () => {
        this.guardando = false;
        this.retiroSeleccionado = null;
        this.aviso = 'Análisis retirado de la Lista AssayLab. Cotizaciones, órdenes, resultados e informes históricos conservaron el código y precio utilizados.';
        this.cargar();
      },
      error: respuesta => {
        this.guardando = false;
        this.error = respuesta.error?.title ?? 'No se pudo retirar el análisis.';
        this.cdr.markForCheck();
      },
    });
  }
  seleccionarArchivo(evento: Event): void { this.archivoLista = (evento.target as HTMLInputElement).files?.item(0) ?? null; this.vistaLista = null; }
  previsualizarLista(): void { if (!this.archivoLista) return; this.guardando = true; this.error = ''; this.http.post<VistaListaAnalisis>('/api/v1/catalogo/lista-laboratorio/previsualizar', this.formularioArchivo()).subscribe({ next: vista => { this.vistaLista = vista; this.guardando = false; this.cdr.markForCheck(); }, error: respuesta => { this.error = respuesta.error?.title ?? 'No se pudo leer el Excel.'; this.guardando = false; this.cdr.markForCheck(); } }); }
  importarLista(): void { if (!this.archivoLista || !this.vistaLista || !this.puedeGestionarPrecios || this.vistaLista.filas.some(fila => fila.observaciones.some(o => o.includes('Código repetido')))) return; this.guardando = true; this.error = ''; this.http.post<ResultadoImportacion>('/api/v1/catalogo/lista-laboratorio/importar', this.formularioArchivo()).subscribe({ next: resultado => { this.aviso = `${resultado.preciosCargados} precios sin IVA quedaron vigentes, incluidos los de valor cero.`; this.guardando = false; this.vistaLista = null; this.archivoLista = null; this.pestana = 'lista'; this.cargar(); }, error: respuesta => { this.error = respuesta.error?.title ?? 'No se pudo importar la lista.'; this.guardando = false; this.cdr.markForCheck(); } }); }
  private formularioArchivo(): FormData { const datos = new FormData(); if (this.archivoLista) datos.append('archivo', this.archivoLista); return datos; }
  aplicarFiltros(): void { this.cargar(1); }
  limpiarFiltros(): void {
    this.filtroCodigo = ''; this.filtroNombre = ''; this.precioMinimo = null; this.precioMaximo = null;
    this.cargar(1);
  }
  irPagina(pagina: number): void { this.cargar(Math.min(Math.max(1, pagina), this.totalPaginas)); }
  get analisisPagina(): AnalisisCatalogo[] { return this.analisis; }
  get hayCodigosRepetidos(): boolean { return this.vistaLista?.filas.some(fila => fila.observaciones.some(o => o.includes('Código repetido'))) ?? false; }
  get totalPaginas(): number { return Math.max(1, Math.ceil(this.total / this.porPagina)); }
  get puedeGestionarPrecios(): boolean { return this.auth.tienePermiso('PRECIOS_GESTIONAR'); }
}
