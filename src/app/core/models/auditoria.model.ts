export interface EventoAuditoria {
  id: string;
  ocurridoEn: string;
  tema: string;
  temaEtiqueta: string;
  actorId?: string | null;
  actorNombre: string;
  actorEmail?: string | null;
  rol?: string | null;
  accion: string;
  tipoEntidad: string;
  entidadId: string;
  resultado: 'OK' | 'RECHAZADO' | string;
  direccionIp?: string | null;
  idCorrelacion?: string | null;
  antesJson?: string | null;
  despuesJson?: string | null;
  modulo?: string | null;
  moduloEtiqueta?: string | null;
  operacion?: string | null;
  operacionEtiqueta?: string | null;
  tipoRegistro?: string | null;
  tipoRegistroEtiqueta?: string | null;
  accionEtiqueta?: string | null;
  entidadEtiqueta?: string | null;
  cambios?: CambioCampoAuditoria[] | null;
  advertencias?: string[] | null;
  motivo?: string | null;
}

export interface CambioCampoAuditoria {
  ruta: string;
  campo: string;
  tipo: string;
  antesRegistrado: boolean;
  despuesRegistrado: boolean;
  antes: string | null;
  despues: string | null;
}
export interface ResumenAuditoria {
  total: number;
  exitosos: number;
  rechazados: number;
  actores: number;
  ultimoEvento?: string | null;
}

export interface PaginaAuditoria {
  items: EventoAuditoria[];
  total: number;
  pagina: number;
  porPagina: number;
  totalPaginas: number;
  resumen: ResumenAuditoria;
}

export interface CursorAuditoria { ocurridoEn: string; id: string; }
export interface PaginaEventosAuditoria { items: EventoAuditoria[]; siguiente: CursorAuditoria | null; }

export const TEMAS_AUDITORIA: OpcionTemaAuditoria[] = [
  { codigo: 'seguridad', nombre: 'Seguridad y usuarios' },
  { codigo: 'comercial', nombre: 'Solicitudes, cotizaciones y pagos' },
  { codigo: 'laboratorio', nombre: 'Operación del laboratorio' },
  { codigo: 'informes', nombre: 'Informes y documentos' },
  { codigo: 'configuracion', nombre: 'Catálogo, precios y fórmulas' },
  { codigo: 'comunicaciones', nombre: 'Correos, portal y notificaciones' },
];

export interface OpcionUsuarioAuditoria { id: string; nombre: string; email: string; }
export interface OpcionTemaAuditoria { codigo: string; nombre: string; }
export const MODULOS_AUDITORIA: OpcionTemaAuditoria[] = [
  { codigo: 'accesos', nombre: 'Sesiones y accesos' }, { codigo: 'usuarios', nombre: 'Usuarios' },
  { codigo: 'roles', nombre: 'Roles y permisos' }, { codigo: 'clientes', nombre: 'Clientes' },
  { codigo: 'solicitudes', nombre: 'Solicitudes y muestras' }, { codigo: 'cotizaciones', nombre: 'Cotizaciones' },
  { codigo: 'pagos', nombre: 'Pagos' }, { codigo: 'ordenes', nombre: 'Órdenes y asignaciones' },
  { codigo: 'resultados', nombre: 'Resultados y mediciones' }, { codigo: 'correcciones', nombre: 'Correcciones de resultados' },
  { codigo: 'informes', nombre: 'Informes y revisión' }, { codigo: 'historicos', nombre: 'Informes históricos' },
  { codigo: 'firmas', nombre: 'Firma y sello' }, { codigo: 'documentos', nombre: 'Documentos y plantillas' },
  { codigo: 'catalogo', nombre: 'Catálogo de análisis' }, { codigo: 'precios', nombre: 'Listas de precios' },
  { codigo: 'formulas', nombre: 'Fórmulas y variantes' }, { codigo: 'correos', nombre: 'Correos' },
  { codigo: 'notificaciones', nombre: 'Notificaciones' }, { codigo: 'portal', nombre: 'Portal y cuentas de cliente' },
  { codigo: 'sistema', nombre: 'Otros eventos del sistema' },
];
export const OPERACIONES_AUDITORIA: OpcionTemaAuditoria[] = [
  { codigo: 'creacion', nombre: 'Creaciones y registros' }, { codigo: 'modificacion', nombre: 'Ediciones, modificaciones y correcciones' },
  { codigo: 'eliminacion', nombre: 'Eliminaciones' }, { codigo: 'decision', nombre: 'Aprobaciones y autorizaciones' },
  { codigo: 'emision', nombre: 'Emisiones y firma' }, { codigo: 'envio', nombre: 'Envíos y reenvíos' },
  { codigo: 'descarga', nombre: 'Descargas y exportaciones' }, { codigo: 'consulta', nombre: 'Consultas y verificaciones' },
  { codigo: 'acceso', nombre: 'Inicio, renovación y cierre de sesión' }, { codigo: 'flujo', nombre: 'Asignaciones, avances y cierres' },
  { codigo: 'otras', nombre: 'Otras acciones del proceso' },
];
export interface OpcionesAuditoria {
  usuarios: OpcionUsuarioAuditoria[];
  acciones: string[];
  entidades: string[];
  roles: string[];
  temas: OpcionTemaAuditoria[];
  modulos?: OpcionTemaAuditoria[];
  operaciones?: OpcionTemaAuditoria[];
}

export interface FiltrosAuditoria {
  pagina: number;
  porPagina: number;
  busqueda: string;
  usuario: string;
  accion: string;
  entidad: string;
  entidadId: string;
  numeroOrden: string;
  resultado: string;
  rol: string;
  tema: string;
  correlacion: string;
  desde: string;
  hasta: string;
  modulo: string;
  operacion: string;
  tipoRegistro: string;
  desfaseMinutos: number;
}
