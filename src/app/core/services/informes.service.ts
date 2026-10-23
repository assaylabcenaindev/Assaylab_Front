import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface InformeBandeja {
  ordenTrabajoId: string;
  numeroOrden: string;
  enviadaAInformeEn?: string;
  cantidadAnalisis: number;
  documentoId?: string;
  emitidoEn?: string;
}

export interface InformeEmitido {
  ordenTrabajoId: string;
  documentoId: string;
  nombre: string;
  sha256: string;
  emitidoEn: string;
}

@Injectable({ providedIn: 'root' })
export class InformesService {
  private readonly http = inject(HttpClient);

  listar(): Observable<InformeBandeja[]> {
    return this.http.get<InformeBandeja[]>('/api/v1/informes');
  }

  vistaPrevia(ordenTrabajoId: string): Observable<Blob> {
    return this.http.get(`/api/v1/informes/${ordenTrabajoId}/vista-previa`, { responseType: 'blob' });
  }

  emitir(ordenTrabajoId: string): Observable<InformeEmitido> {
    return this.http.post<InformeEmitido>(`/api/v1/informes/${ordenTrabajoId}/emitir`, {});
  }

  descargar(ordenTrabajoId: string): Observable<Blob> {
    return this.http.get(`/api/v1/informes/${ordenTrabajoId}/documento`, { responseType: 'blob' });
  }
}
