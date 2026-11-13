import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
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
  readonly analisisForm = this.fb.nonNullable.group({ codigo: ['', Validators.required], descripcion: ['', Validators.required], valorUnitarioSinIva: [0, [Validators.required, Validators.min(0.01), Validators.pattern(/^(?:\d+(?:\.\d*)?|\.\d+)$/)]] });
  readonly edicionForm = this.fb.nonNullable.group({ codigo: ['', Validators.required], descripcion: ['', Validators.required], valorUnitarioSinIva: [0, [Validators.required, Validators.min(0.01), Validators.pattern(/^(?:\d+(?:\.\d*)?|\.\d+)$/)]] });
  pestana: 'lista' | 'crear' | 'importar' = 'lista'; analisis: AnalisisCatalogo[] = []; listas: ListaPrecio[] = [];
  archivoLista: File | null = null; vistaLista: VistaListaAnalisis | null = null; editarId: string | null = null; panelEdicionAbierto = false; confirmarEdicion = false;
  retiroSeleccionado: AnalisisCatalogo | null = null;
  filtroCodigo = ''; filtroNombre = ''; precioMinimo: number | null = null; precioMaximo: number | null = null;
  pagina = 1; readonly porPagina = 25; cargando = true; guardando = false; error = ''; aviso = '';
  ngOnInit(): void { this.cargar(); }
  cargar(): void { this.cargando = true; this.error = ''; this.http.get<AnalisisCatalogo[]>('/api/v1/catalogo/analisis').subscribe({ next: datos => { this.analisis = datos; this.ajustarPagina(); this.cargarListas(); }, error: () => { this.error = 'No se pudo cargar el catálogo.'; this.cargando = false; this.cdr.markForCheck(); } }); }
  private cargarListas(): void { this.http.get<ListaPrecio[]>('/api/v1/catalogo/listas-precio').subscribe({ next: listas => { this.listas = listas; this.cargando = false; this.cdr.markForCheck(); }, error: () => { this.error = 'No se pudieron cargar las listas de precios.'; this.cargando = false; this.cdr.markForCheck(); } }); }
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
  importarLista(): void { if (!this.archivoLista || !this.vistaLista || !this.puedeGestionarPrecios) return; this.guardando = true; this.error = ''; this.http.post<ResultadoImportacion>('/api/v1/catalogo/lista-laboratorio/importar', this.formularioArchivo()).subscribe({ next: resultado => { this.aviso = `${resultado.preciosCargados} precios sin IVA quedaron vigentes; ${resultado.sinPrecio} registros permanecen pendientes.`; this.guardando = false; this.vistaLista = null; this.archivoLista = null; this.pestana = 'lista'; this.cargar(); }, error: respuesta => { this.error = respuesta.error?.title ?? 'No se pudo importar la lista.'; this.guardando = false; this.cdr.markForCheck(); } }); }
  private formularioArchivo(): FormData { const datos = new FormData(); if (this.archivoLista) datos.append('archivo', this.archivoLista); return datos; }
  aplicarFiltros(): void { this.pagina = 1; }
  limpiarFiltros(): void { this.filtroCodigo = ''; this.filtroNombre = ''; this.precioMinimo = null; this.precioMaximo = null; this.pagina = 1; }
  irPagina(pagina: number): void { this.pagina = Math.min(Math.max(1, pagina), this.totalPaginas); }
  private ajustarPagina(): void { if (this.pagina > this.totalPaginas) this.pagina = this.totalPaginas; }
  get analisisFiltrados(): AnalisisCatalogo[] {
    const busqueda = this.filtroCodigo.trim().toLocaleLowerCase();
    const nombre = this.filtroNombre.trim().toLocaleLowerCase();
    return this.analisis.filter(item => {
      const precio = item.precioVigente;
      const coincideBusqueda = !busqueda
        || item.codigo.toLocaleLowerCase().includes(busqueda)
        || item.nombre.toLocaleLowerCase().includes(busqueda);
      return coincideBusqueda
        && (!nombre || item.nombre.toLocaleLowerCase().includes(nombre))
        && (this.precioMinimo === null || (precio !== null && precio !== undefined && precio >= this.precioMinimo))
        && (this.precioMaximo === null || (precio !== null && precio !== undefined && precio <= this.precioMaximo));
    });
  }
  get analisisPagina(): AnalisisCatalogo[] { const inicio = (this.pagina - 1) * this.porPagina; return this.analisisFiltrados.slice(inicio, inicio + this.porPagina); }
  get totalPaginas(): number { return Math.max(1, Math.ceil(this.analisisFiltrados.length / this.porPagina)); }
  get valorTotalFiltrado(): number { return this.analisisFiltrados.reduce((total, item) => total + (item.precioVigente ?? 0), 0); }
  get listaActiva(): ListaPrecio | undefined { return this.listas.find(lista => lista.activa); }
  get puedeGestionarPrecios(): boolean { return this.auth.tienePermiso('PRECIOS_GESTIONAR'); }
}
