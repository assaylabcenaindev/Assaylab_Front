import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';

export type TipoAnalisis = 'Fisicoquimico' | 'Microbiologico' | 'SinClasificar';
export interface AnalisisCatalogo {
  id: string; codigo: string; nombre: string; tipo: TipoAnalisis; metodoNorma: string;
  unidad: string; referencia: string; tieneFormula: boolean; nota?: string; precioVigente?: number | null; activo: boolean;
}
export interface FilaListaAnalisis {
  fila: number; codigoVisible: string; codigo: string; nombre: string;
  precioSinIva: number | null; observaciones: string[];
}
export interface VistaListaAnalisis {
  sha256: string; total: number; conPrecioPositivo: number; sinPrecio: number;
  precioCero: number; filas: FilaListaAnalisis[];
}
export interface ResultadoImportacion {
  listaId: string; filas: number; analisisNuevos: number;
  preciosCargados: number; sinPrecio: number; yaExistia: boolean;
}
export interface ListaPrecio {
  id: string; nombre: string; vigenteDesde: string; vigenteHasta?: string | null;
  activa: boolean; cantidadPrecios: number;
}

@Component({
  selector: 'app-catalogo', standalone: true, imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './catalogo.component.html', styleUrl: './catalogo.component.css',
})
export class CatalogoComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly tipos: TipoAnalisis[] = ['Fisicoquimico', 'Microbiologico'];
  readonly analisisForm = this.fb.nonNullable.group({
    codigo: ['', Validators.required], nombre: ['', Validators.required], tipo: ['Fisicoquimico' as TipoAnalisis | '', Validators.required],
    metodoNorma: ['', Validators.required], unidad: ['', Validators.required], referencia: ['', Validators.required], tieneFormula: [false],
  });
  readonly listaForm = this.fb.nonNullable.group({ nombre: ['', Validators.required], vigenteDesde: [this.hoy(), Validators.required] });
  analisis: AnalisisCatalogo[] = [];
  listas: ListaPrecio[] = [];
  precios: Record<string, number | null> = {};
  archivoLista: File | null = null;
  vistaLista: VistaListaAnalisis | null = null;
  editarId: string | null = null;
  busquedaAnalisis = '';
  cargando = true;
  guardando = false;
  error = '';
  aviso = '';

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando = true; this.error = '';
    if (!this.puedeGestionarCatalogo) { this.analisis = []; this.cargarListas(); return; }
    this.http.get<AnalisisCatalogo[]>('/api/v1/catalogo/analisis').subscribe({
      next: (datos) => { this.analisis = datos; this.analisis.forEach((a) => this.precios[a.id] = a.precioVigente ?? null); this.cargarListas(); },
      error: () => { this.error = 'No se pudo cargar el catálogo.'; this.cargando = false; this.cdr.markForCheck(); },
    });
  }

  private cargarListas(): void {
    this.http.get<ListaPrecio[]>('/api/v1/catalogo/listas-precio').subscribe({
      next: (listas) => { this.listas = listas; this.cargando = false; this.cdr.markForCheck(); },
      error: () => { this.error = 'No se pudieron cargar las listas de precios.'; this.cargando = false; this.cdr.markForCheck(); },
    });
  }

  guardarAnalisis(): void {
    if (this.analisisForm.invalid) { this.analisisForm.markAllAsTouched(); return; }
    this.guardando = true; this.error = '';
    const peticion = this.editarId
      ? this.http.put(`/api/v1/catalogo/analisis/${this.editarId}`, this.analisisForm.getRawValue())
      : this.http.post('/api/v1/catalogo/analisis', this.analisisForm.getRawValue());
    peticion.subscribe({
      next: () => { this.aviso = this.editarId ? 'Análisis actualizado. Sigue pendiente hasta completar la revisión técnica.' : 'Análisis creado correctamente.'; this.cancelarEdicion(); this.guardando = false; this.cargar(); },
      error: () => { this.error = 'No se pudo guardar el análisis. Verifica que el código no esté repetido.'; this.guardando = false; this.cdr.markForCheck(); },
    });
  }

  guardarLista(): void {
    if (this.listaForm.invalid || this.analisisActivos.length === 0) { this.listaForm.markAllAsTouched(); return; }
    const precios = this.analisisActivos.map((a) => ({ analisisId: a.id, precio: this.precios[a.id] ?? 0 }));
    if (precios.some((p) => p.precio <= 0)) { this.error = 'Asigna un precio positivo a cada análisis antes de crear la lista.'; return; }
    this.guardando = true; this.error = '';
    this.http.post('/api/v1/catalogo/listas-precio', { ...this.listaForm.getRawValue(), precios }).subscribe({
      next: () => { this.aviso = 'Lista de precios creada.'; this.listaForm.reset({ nombre: '', vigenteDesde: this.hoy() }); this.guardando = false; this.cargarListas(); },
      error: () => { this.error = 'No se pudo crear la lista de precios.'; this.guardando = false; this.cdr.markForCheck(); },
    });
  }

  activarLista(lista: ListaPrecio): void {
    if (lista.activa || !confirm(`¿Activar la lista "${lista.nombre}"?`)) return;
    this.error = '';
    this.http.post(`/api/v1/catalogo/listas-precio/${lista.id}/activar`, {}).subscribe({
      next: () => { this.aviso = 'Lista de precios activada.'; this.cargarListas(); },
      error: (respuesta) => {
        this.error = respuesta.status === 422 ? 'La lista debe contener precio para cada análisis activo.'
          : respuesta.status === 404 ? 'La lista ya no existe; actualiza el listado.'
          : respuesta.status === 409 ? 'La lista cambió en otra sesión; actualiza antes de reintentar.'
          : 'No se pudo activar la lista.';
        this.cdr.markForCheck();
      },
    });
  }

  seleccionarArchivo(evento: Event): void {
    this.archivoLista = (evento.target as HTMLInputElement).files?.item(0) ?? null;
    this.vistaLista = null;
  }

  previsualizarLista(): void {
    if (!this.archivoLista) return;
    this.guardando = true; this.error = '';
    this.http.post<VistaListaAnalisis>('/api/v1/catalogo/lista-laboratorio/previsualizar', this.formularioArchivo()).subscribe({
      next: (vista) => { this.vistaLista = vista; this.guardando = false; this.cdr.markForCheck(); },
      error: (respuesta) => { this.error = respuesta.error?.title ?? 'No se pudo leer el Excel.'; this.guardando = false; this.cdr.markForCheck(); },
    });
  }

  importarLista(): void {
    if (!this.archivoLista || !this.vistaLista || !this.puedeGestionarPrecios) return;
    this.guardando = true; this.error = '';
    this.http.post<ResultadoImportacion>('/api/v1/catalogo/lista-laboratorio/importar', this.formularioArchivo()).subscribe({
      next: (resultado) => {
        this.aviso = resultado.yaExistia ? 'Esta versión del Excel ya estaba importada.'
          : `${resultado.filas} análisis revisados; ${resultado.analisisNuevos} nuevos pendientes y ${resultado.preciosCargados} precios sin IVA guardados en una lista sin activar.`;
        this.guardando = false; this.vistaLista = null; this.archivoLista = null; this.cargar();
      },
      error: (respuesta) => { this.error = respuesta.error?.title ?? 'No se pudo importar la lista.'; this.guardando = false; this.cdr.markForCheck(); },
    });
  }

  editarAnalisis(item: AnalisisCatalogo): void {
    this.editarId = item.id;
    this.analisisForm.setValue({ codigo: item.codigo, nombre: item.nombre,
      tipo: item.tipo === 'SinClasificar' ? '' : item.tipo,
      metodoNorma: item.metodoNorma, unidad: item.unidad, referencia: item.referencia,
      tieneFormula: item.tieneFormula });
  }

  cancelarEdicion(): void {
    this.editarId = null;
    this.analisisForm.reset({ codigo: '', nombre: '', tipo: 'Fisicoquimico',
      metodoNorma: '', unidad: '', referencia: '', tieneFormula: false });
  }

  private formularioArchivo(): FormData {
    const datos = new FormData();
    if (this.archivoLista) datos.append('archivo', this.archivoLista);
    return datos;
  }

  get analisisActivos(): AnalisisCatalogo[] { return this.analisis.filter((item) => item.activo); }
  get analisisVisibles(): AnalisisCatalogo[] {
    const texto = this.busquedaAnalisis.trim().toLocaleLowerCase();
    return this.analisis.filter((item) => !texto || `${item.codigo} ${item.nombre}`.toLocaleLowerCase().includes(texto));
  }

  private hoy(): string {
    const fecha = new Date();
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }

  get puedeGestionarCatalogo(): boolean { return this.auth.tienePermiso('CATALOGO_GESTIONAR'); }
  get puedeGestionarPrecios(): boolean { return this.auth.tienePermiso('PRECIOS_GESTIONAR'); }
}
