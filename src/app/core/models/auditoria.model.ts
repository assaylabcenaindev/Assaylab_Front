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

export interface OpcionUsuarioAuditoria { id: string; nombre: string; email: string; }
export interface OpcionTemaAuditoria { codigo: string; nombre: string; }
export interface OpcionesAuditoria {
  usuarios: OpcionUsuarioAuditoria[];
  acciones: string[];
  entidades: string[];
  roles: string[];
  temas: OpcionTemaAuditoria[];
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
}
