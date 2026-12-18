import { HttpClient, HttpContext, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ERROR_SILENCIOSO } from '../interceptors/error.interceptor';

export type EstadoInforme =
  | 'EnRevision'
  | 'CorreccionSolicitada'
  | 'ObservacionesPendientes'
  | 'EnCorreccionAnalisis'
  | 'ListaParaNuevaVersion'
  | 'Autorizado'
  | 'Emitido'
  | 'Anulado';

export interface InformeBandeja {
  observacionRevision?: string;
  observacionCliente?: string;
  vistaPreviaCompartida?: boolean;
  conFirmaYSello?: boolean;
  firmaSugeridaId?: string;
  selloSugeridoId?: string;
  ordenTrabajoId: string;
  informeId?: string;
  numeroOrden: string;
  clienteNombre: string;
  clienteEmail: string;
  enviadaAInformeEn?: string;
  cantidadAnalisis: number;
  numeroVersion?: number;
  estado?: EstadoInforme;
  vistaPreviaDocumentoId?: string;
  documentoFinalId?: string;
  autorizadoEn?: string;
  emitidoEn?: string;
  anuladoEn?: string;
  motivoAnulacion?: string;
}

export interface InformeHistoricoResumen {
  id: string;
  numeroOriginal: string;
  fechaEmisionOriginal: string;
  muestra: string;
  clienteId: string;
  clienteNombre: string;
  clienteEmail: string;
  identificacionSimulada: boolean;
  datosVerificados: boolean;
  pdfSha256: string;
}

export interface InformeHistoricoDetalle {
  id: string;
  numeroOriginal: string;
  fechaEmisionOriginal: string;
  muestra: string;
  clienteId: string;
  datosTranscritosJson: string;
  datosVerificados: boolean;
  pdfSha256: string;
}

export interface ResultadoHistorico {
  parametro: string;
  valor: string;
  unidad: string;
  metodo: string;
  referencia: string;
}

export interface DatosHistoricos {
  observaciones: string;
  resultados: ResultadoHistorico[];
}

export interface RevisionHistoricaResumen { creadaEn: string; motivo: string; }

export interface ClienteHistoricoCreado {
  id: string;
  razonSocial: string;
  identificacionSimulada: boolean;
  portalAsociado: boolean;
}

export interface ClienteHistoricoOpcion { id: string; razonSocial: string; }

export interface ReconstruccionHistoricaResultado {
  informeHistoricoId: string;
  numeroOriginal: string;
  solicitudId: string;
  ordenTrabajoId: string;
  informeResultadosId?: string;
  analisisReconstruidos: number;
  analisisCatalogo: number;
  analisisHistoricosCreados: number;
  yaExistia: boolean;
  estado: string;
}

export interface ReconstruccionHistoricaLote {
  total: number;
  reconstruidos: ReconstruccionHistoricaResultado[];
  errores: { informeHistoricoId: string; error: string }[];
}

export interface InformeRespuesta {
  id: string;
  ordenTrabajoId: string;
  numeroVersion: number;
  estado: EstadoInforme;
  vistaPreviaDocumentoId?: string;
  documentoFinalId?: string;
  nombre?: string;
  sha256?: string;
  autorizadoEn?: string;
  emitidoEn?: string;
  anuladoEn?: string;
  motivoAnulacion?: string;
}

export interface DatosDescriptivosInforme {
  cliente: string;
  direccionCliente: string;
  muestra: string;
  descripcion: string;
  lote: string;
  fechaElaboracion: string;
  fechaVencimiento: string;
  fechaRecepcion: string;
  contenidoDeclarado: string;
  tipoEnvase: string;
}

export interface AnexoNutricionalFila {
  etiqueta: string;
  valor: string;
  unidad: string;
  porcentaje: string;
}

export interface AnexoNutricional {
  tamanioPorcion: string;
  porcionesPorEnvase: string;
  energiaUnidad: string;
  energiaKj: string;
  energiaValor: string;
  energiaGrasaUnidad: string;
  energiaGrasaKj: string;
  energiaGrasaValor: string;
  filas: AnexoNutricionalFila[];
  comentarios: string;
}

export interface AnexoInforme {
  titulo: string;
  subtitulo: string;
  notas: string;
  datos: { etiqueta: string; valor: string; unidad: string }[];
  nutricional?: AnexoNutricional | null;
}

export interface ComplementosInforme {
  sincronizarOrigen?: boolean;
  origenSha256?: string;
  datosDescriptivos?: DatosDescriptivosInforme;
  snapshotSha256: string;
  fechaHoraTomaMuestra: string;
  lugarTomaMuestra: string;
  responsableToma: string;
  muestraTomadaPor: string;
  periodoEnsayo: string;
  temperaturaRecepcion: string;
  /** Dato legado sin captura en formularios; se conserva para no borrar el historial. */
  condicionRecepcion: string;
  contenidoEncontrado: string;
  organolepticos: { parametro: string; resultado: string; parametroOtro?: string; resultadoOtro?: string }[];
  equivalencias: string;
  notas: string;
  notaDescargo: string;
  comentarios: string;
  tituloComplementario: string;
  anexos: AnexoInforme[];
}

export interface DatosInformeEditable {
  origenActualizado?: boolean;
  informeId?: string;
  origen?: { solicitudId: string; sha256: string; cantidadMuestras: number; puedeSincronizar: boolean };
  snapshotSha256: string;
  datos: Omit<ComplementosInforme, 'datosDescriptivos'> & Partial<DatosDescriptivosInforme>;
}

export interface FirmaUsuario {
  id: string;
  nombreArchivo: string;
  tipoContenido: string;
  sha256: string;
  creadaEn: string;
}

@Injectable({ providedIn: 'root' })
export class InformesService {
  private readonly http = inject(HttpClient);

  listar(): Observable<InformeBandeja[]> {
    return this.http.get<InformeBandeja[]>('/api/v1/informes');
  }

  listarPendientes(pagina: number) {
    return this.http.get<{ items: InformeBandeja[]; pagina: number; haySiguiente: boolean }>('/api/v1/informes/pagina', {
      params: { vista: 'pendientes', pagina },
    });
  }

  listarFinales(pagina: number, codigo: string, correo: string) {
    return this.http.get<{ items: { informe: InformeBandeja | null; historico: InformeHistoricoResumen | null }[]; pagina: number; total: number }>('/api/v1/informes/pagina', {
      params: { vista: 'finales', pagina, codigo, correo },
    });
  }

  listarHistoricos(): Observable<InformeHistoricoResumen[]> {
    return this.http.get<InformeHistoricoResumen[]>('/api/v1/informes-historicos');
  }

  descargarHistorico(id: string): Observable<Blob> {
    return this.http.get(`/api/v1/informes-historicos/${encodeURIComponent(id)}/pdf-final`, { responseType: 'blob' });
  }

  obtenerHistorico(id: string): Observable<InformeHistoricoDetalle> {
    return this.http.get<InformeHistoricoDetalle>(`/api/v1/informes-historicos/${encodeURIComponent(id)}`);
  }

  listarRevisionesHistoricas(id: string): Observable<RevisionHistoricaResumen[]> {
    return this.http.get<RevisionHistoricaResumen[]>(`/api/v1/informes-historicos/${encodeURIComponent(id)}/revisiones`);
  }

  guardarTranscripcionHistorica(id: string, datos: DatosHistoricos, verificados: boolean, motivo: string): Observable<void> {
    return this.http.put<void>(`/api/v1/informes-historicos/${encodeURIComponent(id)}/transcripcion`, {
      datosTranscritosJson: JSON.stringify(datos), verificados, motivo,
    });
  }

  crearClienteHistorico(razonSocial: string, correoCuentaPortal?: string): Observable<ClienteHistoricoCreado> {
    return this.http.post<ClienteHistoricoCreado>('/api/v1/clientes-historicos', { razonSocial, correoCuentaPortal });
  }

  listarClientesHistoricos(): Observable<ClienteHistoricoOpcion[]> {
    return this.http.get<ClienteHistoricoOpcion[]>('/api/v1/clientes-historicos');
  }

  importarHistorico(datos: {
    clienteId: string; numeroOriginal: string; fechaEmisionOriginal: string; muestra: string; archivo: File;
  }): Observable<{ id: string; pdfSha256: string }> {
    const formulario = new FormData();
    formulario.append('clienteId', datos.clienteId);
    formulario.append('numeroOriginal', datos.numeroOriginal);
    formulario.append('fechaEmisionOriginal', datos.fechaEmisionOriginal);
    formulario.append('muestra', datos.muestra);
    formulario.append('archivo', datos.archivo);
    return this.http.post<{ id: string; pdfSha256: string }>('/api/v1/informes-historicos', formulario);
  }

  reconstruirProcesosHistoricos(): Observable<ReconstruccionHistoricaLote> {
    return this.http.post<ReconstruccionHistoricaLote>('/api/v1/informes-historicos/reconstruir-procesos', {});
  }

  crearVistaPrevia(ordenTrabajoId: string): Observable<InformeRespuesta> {
    return this.http.post<InformeRespuesta>(
      `/api/v1/ot/${encodeURIComponent(ordenTrabajoId)}/informes/vista-previa`, {},
    );
  }

  obtenerDatos(informeId: string): Observable<DatosInformeEditable> {
    return this.http.get<DatosInformeEditable>(`/api/v1/informes/${encodeURIComponent(informeId)}/datos`);
  }

  guardarComplementos(informeId: string, datos: ComplementosInforme): Observable<DatosInformeEditable> {
    return this.http.put<DatosInformeEditable>(`/api/v1/informes/${encodeURIComponent(informeId)}/complementos`, datos, {
      context: new HttpContext().set(ERROR_SILENCIOSO, true),
    });
  }

  previsualizarFinal(ordenId: string, conFirmaYSello: boolean, firmaId?: string, selloId?: string): Observable<Blob> {
    return this.http.get(`/api/v1/ot/${encodeURIComponent(ordenId)}/informes/previsualizar-final`, {
      params: { conFirmaYSello, ...(firmaId ? {firmaId} : {}), ...(selloId ? {selloId} : {}) }, responseType: 'blob', context: new HttpContext().set(ERROR_SILENCIOSO, true),
    });
  }

  vistaPrevia(informeId: string): Observable<Blob> {
    return this.http.get(
      `/api/v1/informes/${encodeURIComponent(informeId)}/vista-previa`,
      { responseType: 'blob' },
    );
  }

  enviarVistaPrevia(informeId: string): Observable<{ informeId: string; correoId: string }> {
    return this.http.post<{ informeId: string; correoId: string }>(
      `/api/v1/informes/${encodeURIComponent(informeId)}/enviar-vista-previa`, {},
    );
  }

  solicitarCorreccion(informeId: string, motivo: string): Observable<void> {
    return this.http.post<void>(
      `/api/v1/informes/${encodeURIComponent(informeId)}/solicitar-correccion`, { motivo },
    );
  }

  obtenerFirmaActiva(): Observable<FirmaUsuario> {
    // La ausencia de una firma es un estado inicial válido, no un error visible.
    return this.http.get<FirmaUsuario>('/api/v1/firmas/activa', {
      context: new HttpContext().set(ERROR_SILENCIOSO, true),
    });
  }

  listarFirmas(): Observable<FirmaUsuario[]> { return this.http.get<FirmaUsuario[]>('/api/v1/firmas'); }
  listarSellos(): Observable<FirmaUsuario[]> { return this.http.get<FirmaUsuario[]>('/api/v1/sellos'); }
  imagenCredencial(id: string, tipo: 'firma'|'sello'): Observable<Blob> {
    return this.http.get(`/api/v1/${tipo === 'firma' ? 'firmas' : 'sellos'}/${encodeURIComponent(id)}/imagen`, {responseType: 'blob'});
  }
  retirarCredencial(id: string, tipo: 'firma'|'sello'): Observable<void> {
    return this.http.delete<void>(`/api/v1/${tipo === 'firma' ? 'firmas' : 'sellos'}/${encodeURIComponent(id)}`);
  }

  registrarFirma(archivo: File): Observable<FirmaUsuario> {
    const formulario = new FormData();
    formulario.append('archivo', archivo);
    return this.http.post<FirmaUsuario>('/api/v1/firmas', formulario);
  }

  obtenerFirmaImagen(): Observable<Blob> {
    return this.http.get('/api/v1/firmas/activa/imagen', {
      responseType: 'blob', context: new HttpContext().set(ERROR_SILENCIOSO, true),
    });
  }

  obtenerSelloActivo(): Observable<FirmaUsuario> {
    return this.http.get<FirmaUsuario>('/api/v1/sellos/activo', {
      context: new HttpContext().set(ERROR_SILENCIOSO, true),
    });
  }

  obtenerSelloImagen(): Observable<Blob> {
    return this.http.get('/api/v1/sellos/activo/imagen', {
      responseType: 'blob', context: new HttpContext().set(ERROR_SILENCIOSO, true),
    });
  }

  registrarSello(archivo: File): Observable<FirmaUsuario> {
    const formulario = new FormData();
    formulario.append('archivo', archivo);
    return this.http.post<FirmaUsuario>('/api/v1/sellos', formulario);
  }

  autorizar(informeId: string, firmaId?: string, selloId?: string): Observable<void> {
    return this.http.post<void>(
      `/api/v1/informes/${encodeURIComponent(informeId)}/autorizar`, {
        firmaId: firmaId || null, selloId: selloId || null,
      },
    );
  }

  emitir(informeId: string, idempotencyKey: string): Observable<InformeRespuesta> {
    return this.http.post<InformeRespuesta>(
      `/api/v1/informes/${encodeURIComponent(informeId)}/emitir`, {},
      { headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }) },
    );
  }

  emitirFinal(informeId: string, conFirmaYSello: boolean, idempotencyKey: string, firmaId?: string, selloId?: string): Observable<InformeRespuesta> {
    return this.http.post<InformeRespuesta>(
      '/api/v1/informes/' + encodeURIComponent(informeId) + '/emitir-final',
      { conFirmaYSello, ...(firmaId ? {firmaId} : {}), ...(selloId ? {selloId} : {}) },
      { headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }) },
    );
  }

  asegurarFormatoFinal(informeId: string, idempotencyKey: string): Observable<InformeRespuesta> {
    return this.http.post<InformeRespuesta>(
      `/api/v1/informes/${encodeURIComponent(informeId)}/reemitir-formato`, {},
      { headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }) },
    );
  }

  anular(informeId: string, motivo: string): Observable<void> {
    return this.http.post<void>(
      `/api/v1/informes/${encodeURIComponent(informeId)}/anular`, { motivo },
    );
  }

  reabrir(informeId: string, motivo?: string): Observable<InformeRespuesta> {
    return this.http.post<InformeRespuesta>(
      `/api/v1/informes/${encodeURIComponent(informeId)}/reabrir`, { motivo: motivo ?? null },
    );
  }

  descargar(informeId: string): Observable<Blob> {
    return this.http.get(
      `/api/v1/informes/${encodeURIComponent(informeId)}/documento`,
      { responseType: 'blob' },
    );
  }
}
