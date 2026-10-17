import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, exhaustMap, map, of, timer } from 'rxjs';
import { BandejaNotificaciones, EstadoBandejaNotificaciones } from '../models/notificacion.model';
import { ERROR_SILENCIOSO } from '../interceptors/error.interceptor';

@Injectable({ providedIn: 'root' })
export class NotificacionesService {
  private readonly http = inject(HttpClient);

  listar(noLeidas = false): Observable<BandejaNotificaciones> {
    return this.http.get<BandejaNotificaciones>('/api/v1/notificaciones', {
      params: noLeidas ? { noLeidas: true } : {},
      context: new HttpContext().set(ERROR_SILENCIOSO, true),
    });
  }

  marcarLeida(id: string): Observable<void> {
    return this.http.post<void>(`/api/v1/notificaciones/${id}/leer`, {});
  }

  observar(intervaloMs = 30_000): Observable<EstadoBandejaNotificaciones> {
    return timer(0, intervaloMs).pipe(
      exhaustMap(() => this.listar().pipe(
        map((bandeja) => ({ bandeja, error: false })),
        catchError(() => of({ bandeja: null, error: true })),
      )),
    );
  }
}
