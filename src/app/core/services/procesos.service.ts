import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface ProcesoInterno {
  solicitudId: string;
  numeroOrden: string;
  numeroDocumento?: string;
  clienteNombre: string;
  clienteIdentificacion: string;
  tipoServicio?: string;
  estadoProceso: string;
  cotizacionId?: string;
  cotizacionVersion?: number;
  estadoCotizacion?: string;
  total?: number;
  emitidaEn?: string;
  version?: number;
  estadoSeguimiento: string;
  decisionCliente?: string;
  comentarioCliente?: string;
  respondidaEn?: string;
  pagado?: boolean;
  fechaPago?: string;
  referenciaPago?: string;
  observacionPago?: string;
  documentoId?: string;
  preciosPendientes?: boolean;
}

export interface PaginaProcesos {
  items: ProcesoInterno[];
  page: number;
  pageSize: number;
  total: number;
}

export interface FiltrosProcesos {
  nombre?: string;
  identificacion?: string;
  numeroOrden?: string;
  estado?: string;
  bandeja?: 'seguimiento' | 'finalizadas' | 'todas';
  page?: number;
  pageSize?: number;
}

@Injectable({ providedIn: 'root' })
export class ProcesosService {
  private readonly http = inject(HttpClient);

  listar(filtros: FiltrosProcesos): Observable<PaginaProcesos> {
    let params = new HttpParams()
      .set('page', filtros.page ?? 1)
      .set('pageSize', filtros.pageSize ?? 20);
    if (filtros.nombre?.trim()) params = params.set('nombre', filtros.nombre.trim());
    if (filtros.identificacion?.trim()) params = params.set('identificacion', filtros.identificacion.trim());
    if (filtros.numeroOrden?.trim()) params = params.set('numeroOrden', filtros.numeroOrden.trim());
    if (filtros.estado?.trim()) params = params.set('estado', filtros.estado.trim());
    if (filtros.bandeja) params = params.set('bandeja', filtros.bandeja);
    return this.http.get<PaginaProcesos>('/api/v1/procesos', { params });
  }

  reenviar(cotizacionId: string, idempotencyKey: string): Observable<{ correoId: string; cotizacionId: string }> {
    return this.http.post<{ correoId: string; cotizacionId: string }>(
      `/api/v1/cotizaciones/${cotizacionId}/reenviar`,
      {},
      { headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }) },
    );
  }

  registrarPago(numeroOrden: string, entrada: { pagado: boolean; fecha: string; referencia?: string; observacion?: string }, idempotencyKey: string): Observable<unknown> {
    return this.http.post(`/api/v1/procesos/${encodeURIComponent(numeroOrden)}/pago`, entrada, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }
}
