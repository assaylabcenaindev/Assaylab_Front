export type DecisionCotizacionPortal = 'APROBAR' | 'RECHAZAR' | 'RECOTIZAR';
export type DecisionSolicitudPortal = 'APROBAR' | 'CORREGIR' | 'RECHAZAR';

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
  tipoServicio?: string; muestras?: string[]; seguimiento?: PortalSeguimiento;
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
  actualizadoEn: string; solicitud: PortalSolicitudDetalle;
  cotizaciones: PortalCotizacionDetalle[]; lineaTiempo: PortalHito[]; seguimiento?: PortalSeguimiento;
}
export interface PortalContactoSolicitud {
  razonSocial?: string; identificacion?: string; email?: string; telefono?: string;
  direccion?: string; destinatario?: string;
}
export interface PortalMuestraSolicitud {
  nombre: string; matriz?: string; cantidad?: string; observaciones?: string;
  marca?: string; lote?: string; conservacion?: string; descripcion?: string;
  tipoEnvase?: string; contenidoDeclarado?: string; muestraTomadaPor?: string;
  analisis: PortalAnalisisSolicitud[];
}
export interface PortalAnalisisSolicitud { codigo: string; nombre: string; }
export interface PortalSolicitudDetalle {
  id: string; estado: string; numeroRevision: number; estadoRevision?: string;
  comentario?: string; enviadaEn?: string; respondidaEn?: string; puedeResponder: boolean;
  numeroOfertaServicios?: string; formaEntrega?: string;
  facturacion: PortalContactoSolicitud; datosInforme: PortalContactoSolicitud;
  muestras: PortalMuestraSolicitud[]; analisis: PortalAnalisisSolicitud[];
}
export interface RespuestaSolicitudPortal {
  id: string; solicitudId: string; numeroRevision: number; estado: string;
  comentario?: string; respondidaEn?: string;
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

export interface PortalEtapa { codigo: string; titulo: string; estado: string; descripcion: string; }
export interface PortalAvanceAnalisis { estado: string; total: number; completados: number; enCurso: number; porcentaje: number; }
export interface PortalInformeEstado { id: string; numeroVersion: number; estado: string; documentoDisponible: boolean; vistaPreviaDisponible: boolean; emitidoEn?: string; actualizadoEn: string; }
export interface PortalSeguimiento {
  etapaActual: string; mensaje: string; responsable: string; requiereAccionCliente: boolean; finalizado: boolean;
  actualizadoEn: string; etapas: PortalEtapa[]; analisis?: PortalAvanceAnalisis; informe?: PortalInformeEstado; hitos: PortalHito[];
}
export interface VerificacionInformePublica { numeroInforme: string; numeroOrden: string; numeroVersion: number; cliente: string; emitidoEn: string; sha256: string; estado: string; codigoVerificacion?: string; }
