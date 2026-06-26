import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'dashboard',
    renderMode: RenderMode.Client
  },
  {
    path: 'solicitud',
    renderMode: RenderMode.Client
  },
  {
    path: 'cotizacion',
    renderMode: RenderMode.Client
  },
  {
    path: 'portal-cliente',
    renderMode: RenderMode.Client
  },
  {
    path: 'pago-orden',
    renderMode: RenderMode.Client
  },
  {
    path: 'ordenes-analista',
    renderMode: RenderMode.Client
  },
  {
    path: 'registro-resultados',
    renderMode: RenderMode.Client
  },
  {
    path: 'autorizacion-informe',
    renderMode: RenderMode.Client
  },
  {
    path: 'informe-final',
    renderMode: RenderMode.Client
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
