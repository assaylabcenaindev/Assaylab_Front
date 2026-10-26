import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type EstadoInforme =
  | 'EnRevision'
  | 'CorreccionSolicitada'
  | 'Autorizado'
  | 'Emitido'
  | 'Anulado';

export interface InformeBandeja {
  ordenTrabajoId: string;
  informeId?: string;
  numeroOrden: string;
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

  crearVistaPrevia(ordenTrabajoId: string): Observable<InformeRespuesta> {
    return this.http.post<InformeRespuesta>(
      `/api/v1/ot/${encodeURIComponent(ordenTrabajoId)}/informes/vista-previa`, {},
    );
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
    return this.http.get<FirmaUsuario>('/api/v1/firmas/activa');
  }

  registrarFirma(archivo: File): Observable<FirmaUsuario> {
    const formulario = new FormData();
    formulario.append('archivo', archivo);
    return this.http.post<FirmaUsuario>('/api/v1/firmas', formulario);
  }

  autorizar(informeId: string, firmaId?: string): Observable<void> {
    return this.http.post<void>(
      `/api/v1/informes/${encodeURIComponent(informeId)}/autorizar`, { firmaId: firmaId || null },
    );
  }

  emitir(informeId: string, idempotencyKey: string): Observable<InformeRespuesta> {
    return this.http.post<InformeRespuesta>(
      `/api/v1/informes/${encodeURIComponent(informeId)}/emitir`, {},
      { headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }) },
    );
  }

  anular(informeId: string, motivo: string): Observable<void> {
    return this.http.post<void>(
      `/api/v1/informes/${encodeURIComponent(informeId)}/anular`, { motivo },
    );
  }

  descargar(informeId: string): Observable<Blob> {
    return this.http.get(
      `/api/v1/informes/${encodeURIComponent(informeId)}/documento`,
      { responseType: 'blob' },
    );
  }
}
