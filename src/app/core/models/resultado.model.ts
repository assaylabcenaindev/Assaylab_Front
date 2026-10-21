export type TipoCampoResultado = 'decimal' | 'entero' | 'texto';
export type TipoCapturaResultado = 'formula' | 'directa';

export interface CampoResultado {
  clave: string;
  etiqueta: string;
  unidad?: string | null;
  tipo: TipoCampoResultado;
  valor?: string | null;
  requerido: boolean;
}

export interface FormularioResultado {
  resultadoId: string;
  ordenTrabajoId: string;
  otAnalisisId: string;
  numeroOrden: string;
  muestra: { id: string; nombre: string };
  analisis: { id: string; codigo: string; descripcion: string; metodoNorma?: string | null };
  estado: string;
  tipoCaptura: TipoCapturaResultado;
  formula?: {
    id: string;
    numeroVersion: number;
    unidadResultado: string;
    escalaResultado: number;
    esPrototipo: boolean;
  } | null;
  campos: CampoResultado[];
  resultadoCalculado?: { valor: string; unidad: string } | null;
  editadoPor?: { id: string; nombre: string } | null;
  editadoEn?: string | null;
}

export interface FormularioResultadoConEtag {
  formulario: FormularioResultado;
  etag: string;
}

export interface ConflictoResultado {
  title?: string;
  codigo?: string;
  actual?: FormularioResultado;
}
