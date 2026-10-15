import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type TipoPlantillaDocumento = 'cotizacion';

export interface PlantillaDocumentoRespuesta {
  id: string;
  tipo: TipoPlantillaDocumento;
  numeroVersion: number;
  nombre: string;
  activa: boolean;
  version: number;
}

export interface ConfiguracionPlantillaCotizacion {
  organizacion: string;
  titulo: string;
  aviso: string;
  colorPrimario: string;
  piePagina: string;
}

@Injectable({ providedIn: 'root' })
export class PlantillasDocumentoService {
  private readonly http = inject(HttpClient);

  listar(): Observable<PlantillaDocumentoRespuesta[]> {
    return this.http.get<PlantillaDocumentoRespuesta[]>('/api/v1/plantillas-documento');
  }

  crear(
    nombre: string,
    configuracion: ConfiguracionPlantillaCotizacion,
  ): Observable<PlantillaDocumentoRespuesta> {
    return this.http.post<PlantillaDocumentoRespuesta>('/api/v1/plantillas-documento', {
      nombre,
      configuracionJson: JSON.stringify(configuracion),
    });
  }

  activar(id: string): Observable<PlantillaDocumentoRespuesta> {
    return this.http.post<PlantillaDocumentoRespuesta>(
      `/api/v1/plantillas-documento/${id}/activar`,
      {},
    );
  }
}
