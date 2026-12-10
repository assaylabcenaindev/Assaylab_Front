import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export type FormaEntregaInforme = 'fisico' | 'digital' | 'fisicoYDigital';
export type ConservacionMuestra = 'ambiente' | 'refrigeracion' | 'congelacion';
export type TipoSuperficie = 'viva' | 'inerte';

export interface ClienteEntrada {
  identificacion: string;
  razonSocial: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  celular?: string;
}
export interface ClienteRespuesta extends ClienteEntrada { id: string; }
export interface DatosInformeEntrada {
  razonSocial?: string;
  direccion?: string;
  destinatario?: string;
  identificacion?: string;
  telefono?: string;
  email?: string;
}
export interface EntregaSolicitudEntrada {
  formaInforme?: FormaEntregaInforme;
  entregadoPor?: string;
  recibidoPor?: string;
  fechaEnvio?: string;
  fechaRecepcion?: string;
}
export interface InformacionSanitariaNutricionalEntrada {
  aplica: boolean;
  tipoEmpaque?: string;
  tamanosPresentacion?: string;
  tiempoVidaUtil?: string;
  tamanoPorcion?: string;
}
export interface SuperficieEntrada {
  aplica: boolean;
  descripcion?: string;
  tipo?: TipoSuperficie;
  dimensionAreaMuestreada?: string;
  diluciones?: string;
}
export interface ValidacionDesinfectanteEntrada { aplica: boolean; tiemposAccion?: string; }
export interface OrganolepticoAdicional { parametro: string; resultado: string; }
export interface OrganolepticosEntrada { color?: string; olor?: string; sabor?: string; textura?: string; aspecto?: string; estado?: string; apariencia?: string; otros?: OrganolepticoAdicional[]; }
export interface DatosDocumentalesMuestra {
  fechaElaboracion?: string; fechaVencimiento?: string; fechaRecepcion?: string;
  fechaHoraToma?: string; periodoEnsayo?: string; responsableToma?: string;
}
export interface MuestraEntrada {
  id?: string;
  nombre: string;
  matriz?: string;
  cantidad?: string;
  observaciones?: string;
  marca?: string;
  lote?: string;
  fechaElaboracion?: string;
  fechaVencimiento?: string;
  conservacion?: ConservacionMuestra;
  informacionSanitariaNutricional?: InformacionSanitariaNutricionalEntrada;
  superficie?: SuperficieEntrada;
  validacionDesinfectante?: ValidacionDesinfectanteEntrada;
  descripcion?: string;
  fechaHoraToma?: string;
  lugarToma?: string;
  muestraTomadaPor?: string;
  fechaRecepcion?: string;
  periodoEnsayoInicio?: string;
  periodoEnsayoFin?: string;
  condicionesRecepcion?: string;
  temperaturaRecepcion?: string;
  contenidoDeclarado?: string;
  contenidoEncontrado?: string;
  tipoEnvase?: string;
  datosDocumentales?: DatosDocumentalesMuestra;
  periodoEnsayo?: string;
  responsableToma?: string;
  organolepticos?: OrganolepticosEntrada;
  analisisIds?: string[];
  seccionesAnalisis?: SeccionAnalisis[];
}
export interface SeccionAnalisis { nombre: string; analisisIds: string[]; }
export interface MuestraTrazabilidadEntrada {
  muestraId: string;
  matriz?: string;
  datosDocumentales?: DatosDocumentalesMuestra;
  periodoEnsayo?: string;
  responsableToma?: string;
  fechaRecepcion?: string;
  periodoEnsayoInicio?: string;
  periodoEnsayoFin?: string;
  condicionesRecepcion?: string;
  temperaturaRecepcion?: string;
  contenidoEncontrado?: string;
  tipoEnvase?: string;
  organolepticos?: OrganolepticosEntrada;
  confirmarRecepcion?: boolean;
  descripcion?: string;
  lote?: string;
  fechaElaboracion?: string;
  fechaVencimiento?: string;
  fechaHoraToma?: string;
  lugarToma?: string;
  muestraTomadaPor?: string;
  contenidoDeclarado?: string;
}
export interface SolicitudPayload {
  cliente: ClienteEntrada;
  datosInforme?: DatosInformeEntrada;
  entrega?: EntregaSolicitudEntrada;
  numeroOfertaServicios?: string;
  tipoServicio?: string;
  casoEstudioId?: string;
  muestras: MuestraEntrada[];
  analisisIds: string[];
}
export interface MuestraRespuesta extends MuestraEntrada { id: string; }
export interface DatosMuestraExpediente {
  id: string; version: number; estado: string; muestras: MuestraRespuesta[];
  puedeEditar?: boolean; puedeResultados?: boolean;
}
export interface SolicitudRevisionRespuesta {
  id: string;
  numeroRevision: number;
  estado: string;
  comentario?: string;
  enviadaEn: string;
  respondidaEn?: string;
}
export interface EstadoCorreoRevision { destinatario: string; estado: string; aceptadoEn?: string; }
export interface SolicitudRespuesta {
  id: string;
  numeroOrden: string;
  estado: string;
  clienteId: string;
  cliente: ClienteRespuesta;
  datosInforme: DatosInformeEntrada;
  entrega: EntregaSolicitudEntrada;
  numeroOfertaServicios?: string;
  tipoServicio?: string;
  casoEstudioId?: string;
  muestras: MuestraRespuesta[];
  analisisIds: string[];
  version: number;
  revisionCliente?: SolicitudRevisionRespuesta;
}
export interface PaginaSolicitudes { items: SolicitudRespuesta[]; pagina: number; tamano: number; total: number; }
export type GrupoEstadoSolicitud = 'todas' | 'borradores' | 'seguimiento' | 'listas' | 'revision' | 'correcciones' | 'aprobadas' | 'pendientesCotizacion' | 'cerradas';
export interface FiltrosSolicitudes { cliente?: string; identificacion?: string; numeroOrden?: string; }
export interface ValidacionRespuesta { completa: boolean; faltantes: string[]; version: number; }
export interface CasoEstudio { id: string; codigo: string; nombre: string; }
export interface AnalisisCatalogo { id: string; codigo: string; nombre: string; tipo: string; metodoNorma: string; unidad: string; referencia: string; tieneFormula: boolean; tipoResultado?: string; nota?: string; precioVigente?: number | null; }
export interface PaginaAnalisisCatalogo { items: AnalisisCatalogo[]; pagina: number; tamano: number; total: number; }

@Injectable({ providedIn: 'root' })
export class SolicitudesService {
  documento(id:string) { return this.http.get(`/api/v1/solicitudes/${id}/documento`, {responseType:'blob'}); }

  private readonly http = inject(HttpClient);
  casos(): Observable<CasoEstudio[]> { return this.http.get<CasoEstudio[]>('/api/v1/catalogo/casos-estudio'); }
  analisisPorCaso(id: string): Observable<AnalisisCatalogo[]> { return this.http.get<AnalisisCatalogo[]>(`/api/v1/catalogo/casos-estudio/${id}/analisis`); }
  analisisDisponibles(): Observable<AnalisisCatalogo[]> { return this.http.get<AnalisisCatalogo[]>('/api/v1/catalogo/analisis-disponibles'); }
  analisisDisponiblesPaginados(pagina = 1, tamano = 20, buscar = ''): Observable<PaginaAnalisisCatalogo> {
    const params = new URLSearchParams({ pagina: String(pagina), tamano: String(tamano) });
    if (buscar.trim()) params.set('buscar', buscar.trim());
    return this.http.get<PaginaAnalisisCatalogo>(`/api/v1/catalogo/analisis-disponibles/pagina?${params.toString()}`);
  }
  analisisSeleccionados(ids: string[]): Observable<AnalisisCatalogo[]> {
    return this.http.post<AnalisisCatalogo[]>('/api/v1/catalogo/analisis/seleccionados', ids);
  }
  crear(payload: SolicitudPayload): Observable<SolicitudRespuesta> { return this.http.post<SolicitudRespuesta>('/api/v1/solicitudes', this.normalizarPayload(payload)); }
  listar(pagina = 1, tamano = 20, filtro = '', grupoEstado: GrupoEstadoSolicitud = 'todas', filtros: FiltrosSolicitudes = {}): Observable<PaginaSolicitudes> {
    const params = new URLSearchParams({ pagina: String(pagina), tamano: String(tamano) });
    if (filtro.trim()) params.set('filtro', filtro.trim());
    if (grupoEstado !== 'todas') params.set('grupoEstado', grupoEstado);
    for (const clave of ['cliente', 'identificacion', 'numeroOrden'] as const) {
      const valor = filtros[clave]?.trim();
      if (valor) params.set(clave, valor);
    }
    return this.http.get<PaginaSolicitudes>(`/api/v1/solicitudes?${params.toString()}`);
  }
  obtener(id: string): Observable<SolicitudRespuesta> { return this.http.get<SolicitudRespuesta>(`/api/v1/solicitudes/${id}`); }
  actualizar(id: string, version: number, payload: Partial<SolicitudPayload>): Observable<SolicitudRespuesta> { return this.http.put<SolicitudRespuesta>(`/api/v1/solicitudes/${id}`, this.normalizarPayload(payload), { headers: new HttpHeaders({ 'If-Match': `\"${version}\"` }) }); }
  eliminarBorrador(id: string, version: number): Observable<void> {
    return this.http.delete<void>(`/api/v1/solicitudes/${id}`, { headers: new HttpHeaders({ 'If-Match': `\"${version}\"` }) });
  }
  actualizarTrazabilidad(id: string, version: number, muestras: MuestraTrazabilidadEntrada[]): Observable<SolicitudRespuesta> {
    return this.http.put<SolicitudRespuesta>(`/api/v1/solicitudes/${id}/muestras/trazabilidad`, { muestras: muestras.map(m => this.normalizarMuestra(m)) }, { headers: new HttpHeaders({ 'If-Match': `\"${version}\"` }) });
  }
  datosMuestraOrden(ordenId: string): Observable<DatosMuestraExpediente> {
    return this.http.get<DatosMuestraExpediente>(`/api/v1/ot/${encodeURIComponent(ordenId)}/muestras`);
  }
  actualizarMuestraOrden(ordenId: string, seccion: string, version: number, muestras: MuestraTrazabilidadEntrada[]): Observable<DatosMuestraExpediente> {
    return this.http.put<DatosMuestraExpediente>(`/api/v1/ot/${encodeURIComponent(ordenId)}/muestras/${seccion}`,
      { muestras: muestras.map(m => this.normalizarMuestra(m)) },
      { headers: new HttpHeaders({ 'If-Match': `"${version}"` }) });
  }
  private normalizarPayload(payload: Partial<SolicitudPayload>): Partial<SolicitudPayload> {
    return payload.muestras ? { ...payload, muestras: payload.muestras.map(m => this.normalizarMuestra(m)) } : payload;
  }
  private normalizarMuestra<T extends MuestraEntrada | MuestraTrazabilidadEntrada>(muestra: T): T {
    const salida = { ...muestra };
    const documentales = { ...muestra.datosDocumentales };
    for (const campo of ['fechaElaboracion', 'fechaVencimiento', 'fechaRecepcion', 'fechaHoraToma'] as const) {
      const valor = muestra[campo];
      if (typeof valor !== 'string') continue;
      documentales[campo] = valor;
      const exacta = campo === 'fechaHoraToma' ? /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(valor)
        : /^\d{4}-\d{2}-\d{2}$/.test(valor);
      Object.assign(salida, { [campo]: exacta ? valor : null });
    }
    if (typeof muestra.periodoEnsayo === 'string') documentales.periodoEnsayo = muestra.periodoEnsayo;
    if (typeof muestra.responsableToma === 'string') documentales.responsableToma = muestra.responsableToma;
    if (Object.keys(documentales).length) salida.datosDocumentales = documentales;
    return salida;
  }
  validar(id: string): Observable<ValidacionRespuesta> { return this.http.post<ValidacionRespuesta>(`/api/v1/solicitudes/${id}/validar`, {}); }
  enviarRevision(id: string): Observable<SolicitudRespuesta> { return this.http.post<SolicitudRespuesta>(`/api/v1/solicitudes/${id}/enviar-revision`, {}); }
  estadoCorreoRevision(id: string): Observable<EstadoCorreoRevision | null> {
    return this.http.get<EstadoCorreoRevision | null>(`/api/v1/solicitudes/${id}/correo-revision`);
  }
  reenviarRevision(id: string): Observable<EstadoCorreoRevision> {
    return this.http.post<EstadoCorreoRevision>(`/api/v1/solicitudes/${id}/reenviar-revision`, {});
  }
}
