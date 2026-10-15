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
}

export interface LineaCotizacionRespuesta extends LineaCotizacionEntrada {
  id: string;
  codigo: string;
  descripcion: string;
  metodoNorma?: string;
  unidad?: string;
  precioUnitario: number;
  subtotal: number;
}

export interface ActualizarCotizacionRequest {
  lineas: LineaCotizacionEntrada[];
  descuento: number;
  porcentajeImpuesto: number;
  vigenteHasta?: string;
  observaciones?: string;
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
}

@Injectable({ providedIn: 'root' })
export class CotizacionesService {
  private readonly http = inject(HttpClient);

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
