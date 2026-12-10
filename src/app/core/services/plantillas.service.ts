import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

export type TipoPlantilla = 'solicitud'|'cotizacion'|'informeResultados';
export interface PlantillaDocumento {
  id:string;tipo:TipoPlantilla;numeroVersion:number;nombre:string;activa:boolean;version:number;configuracionJson:string;
}
@Injectable({providedIn:'root'})
export class PlantillasService {
  private readonly http=inject(HttpClient);
  listar(){return this.http.get<PlantillaDocumento[]>('/api/v1/plantillas-documento');}
  crear(tipo:TipoPlantilla,nombre:string,configuracion:Record<string,string>){
    return this.http.post<PlantillaDocumento>('/api/v1/plantillas-documento',
      {tipo,nombre,configuracionJson:JSON.stringify(configuracion)});
  }
  activar(id:string){return this.http.post<PlantillaDocumento>(`/api/v1/plantillas-documento/${id}/activar`,{});}
}
