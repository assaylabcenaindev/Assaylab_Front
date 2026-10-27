import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type TipoPlantillaDocumento = 'cotizacion' | 'ordenTrabajo' | 'informeResultados';

export interface PlantillaDocumentoRespuesta {
  id: string;
  tipo: TipoPlantillaDocumento;
  numeroVersion: number;
  nombre: string;
  activa: boolean;
  version: number;
}

export interface ConfiguracionPlantillaDocumento {
  organizacion: string;
  titulo: string;
  aviso: string;
  subtitulo?: string;
  colorPrimario: string;
  piePagina: string;
  responsable?: string;
  cargoResponsable?: string;
  descripcionLaboratorio?: string;
  tituloComplementario?: string;
  notaAcreditacion?: string;
  codigoFormato?: string;
  contactoPie?: string;
}

@Injectable({ providedIn: 'root' })
export class PlantillasDocumentoService {
  private readonly http = inject(HttpClient);

  listar(): Observable<PlantillaDocumentoRespuesta[]> {
    return this.http.get<PlantillaDocumentoRespuesta[]>('/api/v1/plantillas-documento');
  }

  crear(
    nombre: string,
    configuracion: ConfiguracionPlantillaDocumento,
    tipo: TipoPlantillaDocumento,
  ): Observable<PlantillaDocumentoRespuesta> {
    return this.http.post<PlantillaDocumentoRespuesta>('/api/v1/plantillas-documento', {
      nombre,
      configuracionJson: JSON.stringify(configuracion),
      tipo,
    });
  }

  vistaPrevia(
    nombre: string,
    configuracion: ConfiguracionPlantillaDocumento,
    tipo: TipoPlantillaDocumento,
  ): Observable<Blob> {
    return this.http.post('/api/v1/plantillas-documento/vista-previa', {
      nombre,
      configuracionJson: JSON.stringify(configuracion),
      tipo,
    }, { responseType: 'blob' });
  }

  activar(id: string): Observable<PlantillaDocumentoRespuesta> {
    return this.http.post<PlantillaDocumentoRespuesta>(
      `/api/v1/plantillas-documento/${id}/activar`,
      {},
    );
  }
}
