export interface NotificacionResumen {
  id: string;
  evento: string;
  titulo: string;
  mensaje: string;
  entidadTipo: string | null;
  entidadId: string | null;
  creadaEn: string;
  leidaEn: string | null;
}

export interface BandejaNotificaciones {
  items: NotificacionResumen[];
  totalNoLeidas: number;
}

export interface EstadoBandejaNotificaciones {
  bandeja: BandejaNotificaciones | null;
  error: boolean;
}
