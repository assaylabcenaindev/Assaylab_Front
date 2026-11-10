import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AsignacionOrdenTrabajo,
  OrdenTrabajoBandeja,
  OrdenTrabajoDetalle,
} from '../models/orden-trabajo.model';

export type EstadoBandejaPersonal = 'editables' | 'completadas';

@Injectable({ providedIn: 'root' })
export class OrdenesTrabajoService {
  private readonly http = inject(HttpClient);

  listarGeneral(): Observable<OrdenTrabajoBandeja[]> {
    return this.http.get<OrdenTrabajoBandeja[]>('/api/v1/ot/bandeja-general');
  }

  listarPersonal(estado: EstadoBandejaPersonal): Observable<OrdenTrabajoBandeja[]> {
    return this.http.get<OrdenTrabajoBandeja[]>('/api/v1/ot/bandeja-personal', {
      params: new HttpParams().set('estado', estado),
    });
  }

  obtener(id: string): Observable<OrdenTrabajoDetalle> {
    return this.http.get<OrdenTrabajoDetalle>(`/api/v1/ot/${encodeURIComponent(id)}`);
  }

  tomar(id: string): Observable<AsignacionOrdenTrabajo> {
    return this.http.post<AsignacionOrdenTrabajo>(`/api/v1/ot/${encodeURIComponent(id)}/tomar`, {});
  }

  seleccionarVariante(id: string, otAnalisisId: string, formulaVersionId: string): Observable<OrdenTrabajoDetalle> {
    return this.http.post<OrdenTrabajoDetalle>(
      `/api/v1/ot/${encodeURIComponent(id)}/analisis/${encodeURIComponent(otAnalisisId)}/seleccionar-variante`,
      { formulaVersionId },
    );
  }

  enviarAInforme(id: string): Observable<OrdenTrabajoDetalle> {
    return this.http.post<OrdenTrabajoDetalle>(
      `/api/v1/ot/${encodeURIComponent(id)}/enviar-a-informe`,
      {},
    );
  }
}
