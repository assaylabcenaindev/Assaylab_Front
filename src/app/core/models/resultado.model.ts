export type TipoCampoResultado = 'decimal' | 'entero' | 'texto';
export type TipoCapturaResultado = 'formula' | 'directa';

export interface PresentacionResultado {
  origen: string;
  operador?: string | null;
  incertidumbre?: string | null;
  simbolo?: string | null;
  observacion?: string | null;
  metodo?: string | null;
  referencia?: string | null;
}

export interface CampoResultado {
  clave: string;
  etiqueta: string;
  unidad?: string | null;
  tipo: TipoCampoResultado;
  valor?: string | null;
  requerido: boolean;
}

export interface CorreccionResultado {
  id: string;
  motivo: string;
  corregidoPor: { id: string; nombre: string };
  corregidoEn: string;
  valoresAnteriores: Record<string, string | null>;
  valoresNuevos: Record<string, string | null>;
  valorCalculadoAnterior?: string | null;
  valorCalculadoNuevo?: string | null;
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
    tipoConfiguracion: 'formula' | 'valorConstante';
    valorConstante?: string | null;
  } | null;
  campos: CampoResultado[];
  resultadoCalculado?: { valor: string; unidad: string } | null;
  editadoPor?: { id: string; nombre: string } | null;
  editadoEn?: string | null;
  presentacion?: PresentacionResultado;
  correcciones: CorreccionResultado[];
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
