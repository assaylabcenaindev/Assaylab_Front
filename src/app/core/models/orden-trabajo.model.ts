export interface AnalistaAsignado {
  usuarioId: string;
  nombre: string;
  rol?: string | null;
  tomadaEn: string;
}

export interface OrdenTrabajoBandeja {
  id: string;
  numeroOrden: string;
  estado: string;
  prioridad: string;
  creadaEn: string;
  avancePorcentaje: number;
  totalAnalisis: number;
  analisisCompletados: number;
  muestras: string[];
  analistasAsignados: AnalistaAsignado[];
}

export interface OrdenTrabajoAnalisis {
  id: string;
  muestraId: string;
  muestraNombre: string;
  analisisId: string;
  codigoAnalisis: string;
  descripcionAnalisis: string;
  metodoNorma?: string;
  unidad?: string;
  estado: string;
  tipoCaptura: 'formula' | 'directa';
  formulaVersionId?: string | null;
  formulaVersion?: number | null;
  variantesFormula?: VarianteFormulaOrdenTrabajo[];
  valorResultado?: string | null;
  unidadResultado?: string | null;
  resultadoRegistradoEn?: string | null;
  seccion?: string | null;
  analistaAsignadoId?: string | null;
  analistaAsignadoNombre?: string | null;
  analistaAsignadoRol?: string | null;
  analistaAsignadoEn?: string | null;
}

export interface VarianteFormulaOrdenTrabajo {
  id: string;
  numeroVersion: number;
  tipo: 'formula' | 'resultadoDirecto' | 'valorConstante';
  resumen: string;
  unidadResultado: string;
}

export interface OrdenTrabajoDetalle {
  id: string;
  solicitudId: string;
  cotizacionId: string;
  numeroOrden: string;
  estado: string;
  prioridad: string;
  documentoId?: string;
  creadaEn: string;
  enviadaAInformePorId?: string | null;
  enviadaAInformeEn?: string | null;
  avancePorcentaje: number;
  analistasAsignados: AnalistaAsignado[];
  analisis: OrdenTrabajoAnalisis[];
}

export interface AsignacionOrdenTrabajo {
  id: string;
  ordenTrabajoId: string;
  usuarioId: string;
  nombreAnalista: string;
  tomadaEn: string;
}
