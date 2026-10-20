import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type EstadoFormula = 'borrador' | 'activa' | 'retirada';
export type TipoVariableFormula = 'decimal';

export interface VariableFormula {
  nombre: string;
  etiqueta: string;
  unidad: string;
  tipo: TipoVariableFormula;
}

export interface FormulaVersionRespuesta {
  id: string;
  analisisId: string;
  numeroVersion: number;
  expresion: string;
  unidadResultado: string;
  escalaResultado: number;
  estado: EstadoFormula;
  vigenteDesde?: string | null;
  vigenteHasta?: string | null;
  esPrototipo: boolean;
  variables: VariableFormula[];
}

export interface CrearFormulaVersionRequest {
  analisisId: string;
  expresion: string;
  unidadResultado: string;
  escalaResultado: number;
  variables: VariableFormula[];
}

export interface ResultadoPruebaFormula {
  resultado: string;
  unidad: string;
  formulaVersionId: string;
}

@Injectable({ providedIn: 'root' })
export class FormulasService {
  private readonly http = inject(HttpClient);

  listar(analisisId?: string): Observable<FormulaVersionRespuesta[]> {
    const params = analisisId ? new HttpParams().set('analisisId', analisisId) : undefined;
    return this.http.get<FormulaVersionRespuesta[]>('/api/v1/formulas', { params });
  }

  crear(solicitud: CrearFormulaVersionRequest): Observable<FormulaVersionRespuesta> {
    return this.http.post<FormulaVersionRespuesta>('/api/v1/formulas', solicitud);
  }

  probar(id: string, valores: Record<string, string>): Observable<ResultadoPruebaFormula> {
    return this.http.post<ResultadoPruebaFormula>(`/api/v1/formulas/${id}/probar`, { valores });
  }

  activar(id: string): Observable<FormulaVersionRespuesta> {
    return this.http.post<FormulaVersionRespuesta>(`/api/v1/formulas/${id}/activar`, {});
  }
}
