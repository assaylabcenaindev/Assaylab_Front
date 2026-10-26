export type DecisionCotizacionPortal = 'APROBAR' | 'RECHAZAR' | 'RECOTIZAR';

export interface PortalCotizacionResumen {
  id: string;
  numeroVersion: number;
  estado: string;
  total: number;
  emitidaEn?: string;
  decision?: DecisionCotizacionPortal;
  respondidaEn?: string;
}

export interface PortalProcesoResumen {
  numeroOrden: string;
  estado: string;
  creadoEn: string;
  actualizadoEn: string;
  cotizacionVigente?: PortalCotizacionResumen;
}

export interface PortalHito { fecha: string; titulo: string; descripcion?: string; }
export interface PortalLineaCotizacion {
  codigo: string; descripcion: string; metodoNorma?: string; unidad?: string;
  cantidad: number; precioUnitario: number; subtotal: number;
}
export interface PortalCotizacionDetalle extends PortalCotizacionResumen {
  subtotal: number; descuento: number; porcentajeImpuesto: number; impuesto: number;
  vigenteHasta?: string; observaciones?: string; documentoDisponible: boolean;
  lineas: PortalLineaCotizacion[]; comentarioRespuesta?: string; puedeResponder: boolean;
}
export interface PortalProcesoDetalle {
  numeroOrden: string; estado: string; tipoServicio?: string; creadoEn: string;
  actualizadoEn: string; cotizaciones: PortalCotizacionDetalle[]; lineaTiempo: PortalHito[];
}
export interface RespuestaCotizacionPortal {
  id: string; cotizacionId: string; decision: DecisionCotizacionPortal;
  comentario?: string; respondidaEn: string;
}

export interface PortalInformeResumen {
  id: string;
  numeroOrden: string;
  numeroVersion: number;
  emitidoEn: string;
  documentoDisponible: boolean;
}

export interface PortalInformeHistorico {
  id: string;
  numeroOriginal: string;
  fechaEmisionOriginal: string;
  muestra: string;
}
