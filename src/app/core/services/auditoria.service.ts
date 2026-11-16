import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CursorAuditoria, EventoAuditoria, FiltrosAuditoria, OpcionesAuditoria, PaginaEventosAuditoria, ResumenAuditoria } from '../models/auditoria.model';

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly http = inject(HttpClient);

  consultar(filtros: FiltrosAuditoria, cursor?: CursorAuditoria): Observable<PaginaEventosAuditoria> {
    let params = this.parametros(filtros);
    if (cursor) params = params.set('cursorFecha', cursor.ocurridoEn).set('cursorId', cursor.id);
    return this.http.get<PaginaEventosAuditoria>('/api/v1/auditoria/eventos', { params });
  }

  resumen(filtros: FiltrosAuditoria): Observable<ResumenAuditoria> {
    return this.http.get<ResumenAuditoria>('/api/v1/auditoria/resumen', { params: this.parametros(filtros) });
  }

  detalle(id: string): Observable<EventoAuditoria> {
    return this.http.get<EventoAuditoria>(`/api/v1/auditoria/eventos/${id}`);
  }

  opciones(): Observable<OpcionesAuditoria> {
    return this.http.get<OpcionesAuditoria>('/api/v1/auditoria/filtros');
  }

  exportar(filtros: FiltrosAuditoria): Observable<Blob> {
    return this.http.get('/api/v1/auditoria/exportar', {
      params: this.parametros(filtros),
      responseType: 'blob',
    });
  }

  private parametros(filtros: FiltrosAuditoria): HttpParams {
    let parametros = new HttpParams()
      .set('pagina', filtros.pagina)
      .set('porPagina', filtros.porPagina);
    for (const [clave, valor] of Object.entries(filtros)) {
      if (clave === 'pagina' || clave === 'porPagina' || valor === '' || valor == null) continue;
      parametros = parametros.set(clave, String(valor));
    }
    return parametros;
  }
}
