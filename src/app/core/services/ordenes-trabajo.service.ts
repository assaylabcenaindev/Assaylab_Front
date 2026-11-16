import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { ERROR_SILENCIOSO } from '../interceptors/error.interceptor';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AsignacionOrdenTrabajo,
  FiltrosBandejaOrdenTrabajo,
  OrdenTrabajoBandeja,
  OrdenTrabajoDetalle,
  PaginaBandejaOrdenTrabajo,
  PaginaAnalisisOrdenTrabajo,
} from '../models/orden-trabajo.model';

export type EstadoBandejaPersonal = 'editables' | 'completadas';

@Injectable({ providedIn: 'root' })
export class OrdenesTrabajoService {
  private readonly http = inject(HttpClient);
  private readonly contextoLectura = new HttpContext().set(ERROR_SILENCIOSO, true);

  bandeja(vista: 'general' | 'todas' | EstadoBandejaPersonal, pagina: number, filtros?: FiltrosBandejaOrdenTrabajo): Observable<PaginaBandejaOrdenTrabajo> {
    let params = new HttpParams().set('vista', vista).set('pagina', pagina);
    for (const [campo, valor] of Object.entries(filtros ?? {})) {
      const texto = valor.trim();
      if (texto) params = params.set(campo, texto);
    }
    return this.http.get<PaginaBandejaOrdenTrabajo>('/api/v1/ot/bandeja', {
      params, context: this.contextoLectura,
    });
  }

  paginaAnalisis(id: string, pagina: number): Observable<PaginaAnalisisOrdenTrabajo> {
    return this.http.get<PaginaAnalisisOrdenTrabajo>(`/api/v1/ot/${encodeURIComponent(id)}/analisis`, {
      params: { pagina }, context: this.contextoLectura,
    });
  }

  listarGeneral(): Observable<OrdenTrabajoBandeja[]> {
    return this.http.get<OrdenTrabajoBandeja[]>('/api/v1/ot/bandeja-general', { context: this.contextoLectura });
  }

  listarPersonal(estado: EstadoBandejaPersonal): Observable<OrdenTrabajoBandeja[]> {
    return this.http.get<OrdenTrabajoBandeja[]>('/api/v1/ot/bandeja-personal', {
      params: new HttpParams().set('estado', estado),
      context: this.contextoLectura,
    });
  }

  obtener(id: string): Observable<OrdenTrabajoDetalle> {
    return this.http.get<OrdenTrabajoDetalle>(`/api/v1/ot/${encodeURIComponent(id)}`, { context: this.contextoLectura });
  }

  tomar(id: string): Observable<AsignacionOrdenTrabajo> {
    return this.http.post<AsignacionOrdenTrabajo>(`/api/v1/ot/${encodeURIComponent(id)}/tomar`, {});
  }

  dejar(id: string): Observable<void> {
    return this.http.post<void>(`/api/v1/ot/${encodeURIComponent(id)}/dejar`, {});
  }

  seleccionarVariante(id: string, otAnalisisId: string, formulaVersionId: string, reiniciarMediciones = false): Observable<OrdenTrabajoDetalle> {
    return this.http.post<OrdenTrabajoDetalle>(
      `/api/v1/ot/${encodeURIComponent(id)}/analisis/${encodeURIComponent(otAnalisisId)}/seleccionar-variante`,
      { formulaVersionId, reiniciarMediciones },
    );
  }

  tomarAnalisis(id: string, otAnalisisId: string): Observable<OrdenTrabajoDetalle> {
    return this.http.post<OrdenTrabajoDetalle>(
      `/api/v1/ot/${encodeURIComponent(id)}/analisis/${encodeURIComponent(otAnalisisId)}/tomar`,
      {},
    );
  }

  liberarAnalisis(id: string, otAnalisisId: string): Observable<OrdenTrabajoDetalle> {
    return this.http.post<OrdenTrabajoDetalle>(
      `/api/v1/ot/${encodeURIComponent(id)}/analisis/${encodeURIComponent(otAnalisisId)}/liberar`,
      {},
    );
  }

  enviarAInforme(id: string): Observable<OrdenTrabajoDetalle> {
    return this.http.post<OrdenTrabajoDetalle>(
      `/api/v1/ot/${encodeURIComponent(id)}/enviar-a-informe`,
      {},
    );
  }
}
