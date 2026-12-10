import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type EstadoFormula = 'borrador' | 'validada' | 'aprobada' | 'activa' | 'retirada';
export type TipoVariableFormula = 'decimal' | 'entero' | 'texto';
export type TipoConfiguracionFormula = 'formula' | 'resultadoDirecto' | 'valorConstante';

export interface VariableFormula {
  nombre: string;
  etiqueta: string;
  unidad: string;
  tipo: TipoVariableFormula;
}

export interface ConstanteFormula {
  nombre: string;
  etiqueta: string;
  unidad: string;
  valor: number;
}

export interface DependenciaFormula {
  analisisId: string;
  nombre: string;
  etiqueta: string;
  unidad: string;
}

export interface CalculoDerivadoFormula {
  nombre: string;
  etiqueta: string;
  unidad: string;
  expresion: string;
  esResultado?: boolean;
}

export interface CasoPruebaFormula {
  id?: string;
  nombre: string;
  valores: Record<string, string>;
  resultadoEsperado: number | string;
  tolerancia: number | string;
  aceptarDiferencia?: boolean;
  resultadoCalculado?: string | null;
  diferenciaAceptada?: boolean;
}

export interface FormulaVersionRespuesta {
  numeroVariante?: number;
  id: string;
  analisisId: string;
  varianteId: string;
  numeroVersion: number;
  nombre?: string | null;
  expresion: string;
  unidadResultado: string;
  escalaResultado: number;
  estado: EstadoFormula;
  vigenteDesde?: string | null;
  vigenteHasta?: string | null;
  validadaEn?: string | null;
  aprobadaEn?: string | null;
  aprobadaPorId?: string | null;
  tipoConfiguracion: TipoConfiguracionFormula;
  valorConstante?: string | null;
  variables: VariableFormula[];
  constantes: ConstanteFormula[];
  dependencias: DependenciaFormula[];
  calculosDerivados: CalculoDerivadoFormula[];
  casosPrueba: CasoPruebaFormula[];
  metodoNorma?: string | null;
  limiteCuantificacion?: string | null;
  soloCotizacion?: boolean;
}

export type ResumenVersionFormula = Pick<FormulaVersionRespuesta,
  'id' | 'analisisId' | 'varianteId' | 'numeroVersion' | 'nombre' | 'expresion' | 'unidadResultado' | 'estado' | 'tipoConfiguracion' | 'valorConstante'>;

export interface AnalisisCatalogoFormula {
  id: string;
  codigo: string;
  nombre: string;
  unidad: string;
  tieneFormula: boolean;
  precioVigente?: number | null;
  activo?: boolean;
  variantes?: number;
  versiones?: number;
  activa?: boolean;
  estado?: EstadoFormula | null;
}

export interface ResumenVarianteFormula {
  numeroVariante?: number;
  id: string;
  cantidad: number;
  activa: boolean;
  actual: Pick<ResumenVersionFormula, 'id' | 'numeroVersion' | 'nombre' | 'estado' | 'expresion' | 'unidadResultado'>
    & { esDirecta: boolean; sinEntradas: boolean; escalaResultado?: number;
      metodoNorma?: string | null; limiteCuantificacion?: string | null; camposEntrada?: number; cantidadConstantes?: number; cantidadDependencias?: number };
}

export interface UsosVarianteFormula {
  varianteId: string;
  totalInformes: number;
  totalOrdenes: number;
  pagina: number;
  haySiguiente: boolean;
  ordenes?: { ordenTrabajoId: string; numeroOrden: string; estado: string; versionesFormula: number[] }[];
  items: { informeId: string; ordenTrabajoId: string; numeroOrden: string; numeroVersion: number;
    estado: string; creadoEn: string; vigente: boolean; versionesFormula: number[] }[];
}

export interface PaginaFormula<T> { items: T[]; pagina: number; haySiguiente: boolean; }

export interface CrearFormulaVersionRequest {
  analisisId: string;
  nombre: string;
  expresion: string;
  unidadResultado: string;
  escalaResultado: number;
  variables: VariableFormula[];
  constantes: ConstanteFormula[];
  dependencias: DependenciaFormula[];
  calculosDerivados: CalculoDerivadoFormula[];
  casosPrueba: CasoPruebaFormula[];
  tipoConfiguracion?: TipoConfiguracionFormula;
  valorConstante?: number | null;
  varianteId?: string | null;
  mantenerVariante?: boolean;
  numeroVersionEsperado?: number;
  metodoNorma?: string;
  limiteCuantificacion?: string | null;
  soloCotizacion?: boolean;
}

export interface ResultadoPruebaFormula {
  resultado: string;
  unidad: string;
  formulaVersionId: string;
}

export interface ResultadoSimulacionBorrador {
  resultado: string;
  unidad: string;
  escala: number;
  diferencia?: string | null;
}

export interface ResultadoCargaFormatos {
  creadas: string[];
  omitidas: string[];
  faltantes: string[];
}

export interface CasoValidacionFormula {
  id: string;
  nombre: string;
  resultado: string;
  esperado: string;
  tolerancia: string;
  aprobado: boolean;
}

export interface ResultadoValidacionFormula {
  aprobada: boolean;
  casos: CasoValidacionFormula[];
}

@Injectable({ providedIn: 'root' })
export class FormulasService {
  private readonly http = inject(HttpClient);

  buscarCatalogo(pagina: number, filtro: string, configuradas: boolean, minimo?: number, maximo?: number) {
    const params: Record<string, string | number | boolean> = { pagina, filtro, configuradas };
    if (minimo !== undefined) params['minimo'] = minimo;
    if (maximo !== undefined) params['maximo'] = maximo;
    return this.http.get<PaginaFormula<AnalisisCatalogoFormula>>('/api/v1/formulas/catalogo', { params });
  }

  variantes(analisisId: string) {
    return this.http.get<ResumenVarianteFormula[]>(`/api/v1/formulas/analisis/${encodeURIComponent(analisisId)}/variantes`);
  }

  usosVariante(varianteId: string, pagina = 1): Observable<UsosVarianteFormula> {
    return this.http.get<UsosVarianteFormula>(`/api/v1/formulas/variantes/${encodeURIComponent(varianteId)}/usos`,
      { params: { pagina } });
  }

  historial(analisisId: string, pagina: number, varianteId?: string) {
    const params: Record<string, string | number> = { pagina };
    if (varianteId) params['varianteId'] = varianteId;
    return this.http.get<PaginaFormula<ResumenVersionFormula>>(`/api/v1/formulas/analisis/${encodeURIComponent(analisisId)}/historial`, { params });
  }

  obtenerVersion(id: string) {
    return this.http.get<FormulaVersionRespuesta>(`/api/v1/formulas/${encodeURIComponent(id)}`);
  }

  listar(analisisId?: string): Observable<FormulaVersionRespuesta[]> {
    const params = analisisId ? new HttpParams().set('analisisId', analisisId) : undefined;
    return this.http.get<FormulaVersionRespuesta[]>('/api/v1/formulas', { params });
  }

  crear(solicitud: CrearFormulaVersionRequest): Observable<FormulaVersionRespuesta> {
    return this.http.post<FormulaVersionRespuesta>('/api/v1/formulas', solicitud);
  }

  simular(
    formula: CrearFormulaVersionRequest,
    valores: Record<string, string>,
    resultadoEsperado?: number,
  ): Observable<ResultadoSimulacionBorrador> {
    return this.http.post<ResultadoSimulacionBorrador>('/api/v1/formulas/simular', { formula, valores, resultadoEsperado });
  }

  cargarFormatosReales(): Observable<ResultadoCargaFormatos> {
    return this.http.post<ResultadoCargaFormatos>('/api/v1/formulas/cargar-formatos-reales', {});
  }

  probar(id: string, valores: Record<string, string>): Observable<ResultadoPruebaFormula> {
    return this.http.post<ResultadoPruebaFormula>(`/api/v1/formulas/${id}/probar`, { valores });
  }

  activar(id: string): Observable<void> {
    return this.http.post<void>(`/api/v1/formulas/${id}/activar`, {});
  }

  validar(id: string): Observable<ResultadoValidacionFormula> {
    return this.http.post<ResultadoValidacionFormula>(`/api/v1/formulas/${id}/validar`, {});
  }

  aprobar(id: string): Observable<void> {
    return this.http.post<void>(`/api/v1/formulas/${id}/aprobar`, {});
  }

  retirar(id: string): Observable<void> {
    return this.http.post<void>(`/api/v1/formulas/${id}/retirar`, {});
  }
}
