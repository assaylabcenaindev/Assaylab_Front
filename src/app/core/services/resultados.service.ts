import { HttpClient, HttpContext, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { FormularioResultado, FormularioResultadoConEtag, PresentacionResultado } from '../models/resultado.model';
import { ERROR_SILENCIOSO } from '../interceptors/error.interceptor';

@Injectable({ providedIn: 'root' })
export class ResultadosService {
  private readonly http = inject(HttpClient);

  dependencias(id: string) {
    return this.http.get<{disponibles: {id: string; nombre: string; valor: string}[]; seleccionadas: Record<string,string>}>(`/api/v1/resultados/${id}/dependencias`);
  }

  mapearDependencias(id: string, seleccionadas: Record<string,string>) {
    return this.http.put<void>(`/api/v1/resultados/${id}/dependencias`, seleccionadas);
  }

  obtener(ordenId: string, otAnalisisId: string): Observable<FormularioResultadoConEtag> {
    return this.http.get<FormularioResultado>(
      `/api/v1/ot/${encodeURIComponent(ordenId)}/analisis/${encodeURIComponent(otAnalisisId)}/formulario`,
      { observe: 'response' },
    ).pipe(map((respuesta) => this.mapear(respuesta)));
  }

  guardar(
    resultadoId: string,
    valores: Record<string, string>,
    etag: string,
    formulaVersionId?: string,
    presentacion?: PresentacionResultado,
  ): Observable<FormularioResultadoConEtag> {
    return this.http.put<FormularioResultado>(
      `/api/v1/resultados/${encodeURIComponent(resultadoId)}`,
      { formulaVersionId: formulaVersionId ?? null, valores, ...(presentacion ? { presentacion } : {}) },
      { observe: 'response', headers: { 'If-Match': etag } },
    ).pipe(map((respuesta) => this.mapear(respuesta)));
  }

  completar(ordenId: string, otAnalisisId: string, etag: string): Observable<FormularioResultadoConEtag> {
    return this.http.post<FormularioResultado>(
      `/api/v1/ot/${encodeURIComponent(ordenId)}/analisis/${encodeURIComponent(otAnalisisId)}/completar`,
      {},
      { observe: 'response', headers: { 'If-Match': etag }, context: new HttpContext().set(ERROR_SILENCIOSO, true) },
    ).pipe(map((respuesta) => this.mapear(respuesta)));
  }

  corregir(
    resultadoId: string,
    motivo: string,
    valores: Record<string, string>,
    etag: string,
    presentacion?: PresentacionResultado,
  ): Observable<FormularioResultadoConEtag> {
    return this.http.post<FormularioResultado>(
      `/api/v1/resultados/${encodeURIComponent(resultadoId)}/correcciones`,
      { motivo, valores, ...(presentacion ? { presentacion } : {}) },
      { observe: 'response', headers: { 'If-Match': etag } },
    ).pipe(map((respuesta) => this.mapear(respuesta)));
  }

  previsualizarCorreccion(
    resultadoId: string,
    valores: Record<string, string>,
    etag: string,
  ): Observable<{ valor: string | null; unidad: string }> {
    return this.http.post<{ valor: string | null; unidad: string }>(
      `/api/v1/resultados/${encodeURIComponent(resultadoId)}/correcciones/previsualizar`,
      { valores },
      { headers: { 'If-Match': etag } },
    );
  }

  private mapear(respuesta: HttpResponse<FormularioResultado>): FormularioResultadoConEtag {
    if (!respuesta.body) throw new Error('La API no devolvió el formulario de resultados.');
    return { formulario: respuesta.body, etag: respuesta.headers.get('ETag') ?? '' };
  }
}
