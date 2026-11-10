import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { FiltrosAuditoria, OpcionesAuditoria, PaginaAuditoria } from '../models/auditoria.model';

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly http = inject(HttpClient);

  consultar(filtros: FiltrosAuditoria): Observable<PaginaAuditoria> {
    return this.http.get<PaginaAuditoria>('/api/v1/auditoria', { params: this.parametros(filtros) });
  }

  opciones(): Observable<OpcionesAuditoria> {
    return this.http.get<OpcionesAuditoria>('/api/v1/auditoria/opciones');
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
