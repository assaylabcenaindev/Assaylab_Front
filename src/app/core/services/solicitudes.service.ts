import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ClienteEntrada { identificacion: string; razonSocial: string; email?: string; telefono?: string; direccion?: string; }
export interface MuestraEntrada { id?: string; nombre: string; matriz?: string; cantidad?: string; observaciones?: string; }
export interface SolicitudPayload { cliente: ClienteEntrada; tipoServicio?: string; casoEstudioId?: string; muestras: MuestraEntrada[]; analisisIds: string[]; }
export interface MuestraRespuesta extends MuestraEntrada { id: string; }
export interface SolicitudRespuesta { id: string; numeroOrden: string; estado: string; clienteId: string; cliente: ClienteEntrada; tipoServicio?: string; casoEstudioId?: string; muestras: MuestraRespuesta[]; analisisIds: string[]; version: number; }
export interface PaginaSolicitudes { items: SolicitudRespuesta[]; pagina: number; tamano: number; total: number; }
export interface ValidacionRespuesta { completa: boolean; faltantes: string[]; }
export interface CasoEstudio { id: string; codigo: string; nombre: string; }
export interface AnalisisCatalogo { id: string; codigo: string; nombre: string; tipo: string; metodoNorma: string; unidad: string; referencia: string; tieneFormula: boolean; nota?: string; precioVigente?: number | null; }

@Injectable({ providedIn: 'root' })
export class SolicitudesService {
  private readonly http = inject(HttpClient);
  casos(): Observable<CasoEstudio[]> { return this.http.get<CasoEstudio[]>('/api/v1/catalogo/casos-estudio'); }
  analisisPorCaso(id: string): Observable<AnalisisCatalogo[]> { return this.http.get<AnalisisCatalogo[]>(`/api/v1/catalogo/casos-estudio/${id}/analisis`); }
  crear(payload: SolicitudPayload): Observable<SolicitudRespuesta> { return this.http.post<SolicitudRespuesta>('/api/v1/solicitudes', payload); }
  listar(pagina = 1, tamano = 50, filtro = ''): Observable<PaginaSolicitudes> {
    const params = new URLSearchParams({ pagina: String(pagina), tamano: String(tamano) });
    if (filtro.trim()) params.set('filtro', filtro.trim());
    return this.http.get<PaginaSolicitudes>(`/api/v1/solicitudes?${params.toString()}`);
  }
  obtener(id: string): Observable<SolicitudRespuesta> { return this.http.get<SolicitudRespuesta>(`/api/v1/solicitudes/${id}`); }
  actualizar(id: string, version: number, payload: Partial<SolicitudPayload>): Observable<SolicitudRespuesta> { return this.http.put<SolicitudRespuesta>(`/api/v1/solicitudes/${id}`, payload, { headers: new HttpHeaders({ 'If-Match': `\"${version}\"` }) }); }
  validar(id: string): Observable<ValidacionRespuesta> { return this.http.post<ValidacionRespuesta>(`/api/v1/solicitudes/${id}/validar`, {}); }
}
