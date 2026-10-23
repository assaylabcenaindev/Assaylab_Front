import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type TipoDocumentoReferencia = 'informe' | 'hojaCalculo' | 'formato' | 'otro';

export interface DocumentoReferencia {
  id: string;
  titulo: string;
  tipo: TipoDocumentoReferencia;
  observaciones?: string | null;
  ordenTrabajoId?: string | null;
  nombreArchivo: string;
  tipoContenido: string;
  tamanoBytes: number;
  creadoEn: string;
  actualizadoEn: string;
}

@Injectable({ providedIn: 'root' })
export class DocumentosReferenciaService {
  private readonly http = inject(HttpClient);

  listar(): Observable<DocumentoReferencia[]> {
    return this.http.get<DocumentoReferencia[]>('/api/v1/documentos-referencia');
  }

  cargar(archivos: File[], tipo: TipoDocumentoReferencia, observaciones: string): Observable<DocumentoReferencia[]> {
    const datos = new FormData();
    archivos.forEach((archivo) => datos.append('archivos', archivo));
    datos.append('tipo', tipo);
    if (observaciones.trim()) datos.append('observaciones', observaciones.trim());
    return this.http.post<DocumentoReferencia[]>('/api/v1/documentos-referencia', datos);
  }

  actualizar(documento: DocumentoReferencia): Observable<DocumentoReferencia> {
    return this.http.put<DocumentoReferencia>(`/api/v1/documentos-referencia/${documento.id}`, {
      titulo: documento.titulo,
      tipo: documento.tipo,
      observaciones: documento.observaciones ?? null,
      ordenTrabajoId: documento.ordenTrabajoId ?? null,
    });
  }

  descargar(id: string): Observable<Blob> {
    return this.http.get(`/api/v1/documentos-referencia/${id}/archivo`, { responseType: 'blob' });
  }
}
