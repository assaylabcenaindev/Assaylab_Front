import { HttpClient, HttpContext, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ERROR_SILENCIOSO } from '../interceptors/error.interceptor';
import {
  DecisionCotizacionPortal, DecisionSolicitudPortal, PortalInformeHistorico, PortalInformeResumen, PortalProcesoDetalle, PortalProcesoResumen,
  RespuestaCotizacionPortal, RespuestaSolicitudPortal,
} from '../models/portal.model';

@Injectable({ providedIn: 'root' })
export class PortalService {
  private readonly http = inject(HttpClient);
  private readonly contextoListado = new HttpContext().set(ERROR_SILENCIOSO, true);

  activarCuenta(token: string, nuevaClave: string): Observable<void> {
    return this.http.post<void>('/api/v1/portal/activar', { token, nuevaClave });
  }
  listarProcesos(): Observable<PortalProcesoResumen[]> {
    return this.http.get<PortalProcesoResumen[]>('/api/v1/portal/procesos', { context: this.contextoListado });
  }
  obtenerProceso(numeroOrden: string): Observable<PortalProcesoDetalle> {
    return this.http.get<PortalProcesoDetalle>(`/api/v1/portal/procesos/${encodeURIComponent(numeroOrden)}`);
  }
  descargarCotizacion(id: string): Observable<Blob> {
    return this.http.get(`/api/v1/portal/cotizaciones/${id}/documento`, { responseType: 'blob' });
  }
  listarInformes(): Observable<PortalInformeResumen[]> {
    return this.http.get<PortalInformeResumen[]>('/api/v1/portal/informes', { context: this.contextoListado });
  }
  listarInformesHistoricos(): Observable<PortalInformeHistorico[]> {
    return this.http.get<PortalInformeHistorico[]>('/api/v1/portal/informes-historicos', { context: this.contextoListado });
  }
  descargarInformeHistorico(id: string): Observable<Blob> {
    return this.http.get(`/api/v1/portal/informes-historicos/${encodeURIComponent(id)}/documento`, { responseType: 'blob' });
  }
  descargarInforme(id: string): Observable<Blob> {
    return this.http.get(`/api/v1/portal/informes/${id}/documento`, { responseType: 'blob' });
  }
  responderCotizacion(
    id: string, decision: DecisionCotizacionPortal, comentario: string | undefined,
    idempotencyKey: string,
  ): Observable<RespuestaCotizacionPortal> {
    return this.http.post<RespuestaCotizacionPortal>(
      `/api/v1/portal/cotizaciones/${id}/respuesta`,
      { decision, comentario },
      { headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }) },
    );
  }
  responderSolicitud(
    id: string, decision: DecisionSolicitudPortal, comentario: string | undefined,
    idempotencyKey: string,
  ): Observable<RespuestaSolicitudPortal> {
    return this.http.post<RespuestaSolicitudPortal>(
      `/api/v1/portal/solicitudes/${id}/respuesta`,
      { decision, comentario },
      { headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }) },
    );
  }
}
