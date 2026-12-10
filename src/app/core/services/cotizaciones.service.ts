import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type EstadoCotizacion = 'borrador' | 'emitida' | 'reemplazada';

export interface ClienteCotizacionSnapshot {
  identificacion: string;
  razonSocial: string;
  direccion?: string;
  email?: string;
  telefono?: string;
  celular?: string;
}

export interface LineaCotizacionEntrada {
  analisisId: string;
  cantidad: number;
  formulaVersionId?: string | null;
}

export interface LineaCotizacionRespuesta extends LineaCotizacionEntrada {
  id: string;
  codigo: string;
  descripcion: string;
  metodoNorma?: string;
  unidad?: string;
  precioUnitario: number;
  subtotal: number;
  limiteCuantificacion?: string | null;
  soloCotizacion?: boolean;
  grupo?: string | null;
}

export interface ActualizarCotizacionRequest {
  lineas: LineaCotizacionEntrada[];
  descuento: number;
  porcentajeImpuesto: number;
  vigenteHasta?: string;
  observaciones?: string;
  actualizarPrecios?: boolean;
}

export interface CotizacionRespuesta {
  id: string;
  solicitudId: string;
  numeroOrden: string;
  numeroVersion: number;
  estado: EstadoCotizacion;
  cliente: ClienteCotizacionSnapshot;
  lineas: LineaCotizacionRespuesta[];
  subtotal: number;
  descuento: number;
  porcentajeImpuesto: number;
  impuesto: number;
  total: number;
  vigenteHasta?: string;
  observaciones?: string;
  emitidaEn?: string;
  emitidaPor?: string;
  cotizacionOrigenId?: string;
  motivoVersion?: string;
  documentoId?: string;
  version: number;
  numeroDocumento?: string;
  datosModificadosEn?: string;
  preciosPendientes?: string[] | null;
}

export interface DatosDocumentoCotizacion {
  titulo: string; destinatario?: string | null; email?: string | null; telefono?: string | null;
  introduccion?: string | null; nota?: string | null; formaPago?: string | null;
  validezOferta?: string | null; informacionMuestras?: string | null; tiempoEntrega?: string | null;
  preciosPendientes?: string[] | null;
}
export interface DatosCotizacionRespuesta {
  datos: DatosDocumentoCotizacion; numeroDocumento: string; version: number; versionSolicitud: number;
  editable: boolean; puedeSincronizarSolicitud: boolean;
  datosModificadosEn?: string;
}
export interface FormulaCotizacion {
  numeroVariante?: number;
  id: string; analisisId: string; nombre?: string; numeroVersion: number;
  metodoNorma?: string | null; limiteCuantificacion?: string | null; unidadResultado: string; soloCotizacion: boolean;
  tipoConfiguracion?: 'resultadoDirecto' | 'formula' | 'valorConstante';
  expresion?: string;
  activa?: boolean;
}

@Injectable({ providedIn: 'root' })
export class CotizacionesService {
  private readonly http = inject(HttpClient);

  formulas(analisisId: string, incluirVersionId?: string) {
    const params = incluirVersionId ? { incluirVersionId } : undefined;
    return this.http.get<FormulaCotizacion[]>(`/api/v1/cotizaciones/formulas/${analisisId}`, { params });
  }
  datosDocumento(id: string) {
    return this.http.get<DatosCotizacionRespuesta>(`/api/v1/cotizaciones/${id}/datos-documento`);
  }
  guardarDatos(id: string, version: number, datos: DatosDocumentoCotizacion,
    versionSolicitud: number, sincronizarSolicitud: boolean, motivo: string) {
    return this.http.put<DatosCotizacionRespuesta>(`/api/v1/cotizaciones/${id}/datos-documento`,
      { datos, versionSolicitud, sincronizarSolicitud, motivo },
      { headers: new HttpHeaders({ 'If-Match': `"${version}"` }) });
  }
  vistaPrevia(id: string) {
    return this.http.get(`/api/v1/cotizaciones/${id}/vista-previa`, { responseType: 'blob' });
  }

  crearDesdeSolicitud(solicitudId: string): Observable<CotizacionRespuesta> {
    return this.http.post<CotizacionRespuesta>(
      `/api/v1/solicitudes/${solicitudId}/cotizaciones`,
      {},
    );
  }

  obtener(id: string): Observable<CotizacionRespuesta> {
    return this.http.get<CotizacionRespuesta>(`/api/v1/cotizaciones/${id}`);
  }

  listarPorNumeroOrden(numeroOrden: string): Observable<CotizacionRespuesta[]> {
    return this.http.get<CotizacionRespuesta[]>(
      `/api/v1/procesos/${encodeURIComponent(numeroOrden)}/cotizaciones`,
    );
  }

  actualizar(
    id: string,
    version: number,
    payload: ActualizarCotizacionRequest,
  ): Observable<CotizacionRespuesta> {
    return this.http.put<CotizacionRespuesta>(`/api/v1/cotizaciones/${id}`, payload, {
      headers: new HttpHeaders({ 'If-Match': `"${version}"` }),
    });
  }

  emitir(
    id: string,
    version: number,
    idempotencyKey: string,
  ): Observable<CotizacionRespuesta> {
    return this.http.post<CotizacionRespuesta>(`/api/v1/cotizaciones/${id}/emitir`, {}, {
      headers: new HttpHeaders({
        'If-Match': `"${version}"`,
        'Idempotency-Key': idempotencyKey,
      }),
    });
  }

  crearNuevaVersion(
    id: string,
    version: number,
    motivo: string,
    idempotencyKey: string,
  ): Observable<CotizacionRespuesta> {
    return this.http.post<CotizacionRespuesta>(
      `/api/v1/cotizaciones/${id}/nueva-version`,
      { motivo },
      {
        headers: new HttpHeaders({
          'If-Match': `"${version}"`,
          'Idempotency-Key': idempotencyKey,
        }),
      },
    );
  }

  descargarDocumento(id: string): Observable<Blob> {
    return this.http.get(`/api/v1/cotizaciones/${id}/documento`, {
      responseType: 'blob',
    });
  }
}
