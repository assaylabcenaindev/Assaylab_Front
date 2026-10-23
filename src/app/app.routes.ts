import { Routes } from '@angular/router';
import {
  authGuard, clientePortalGuard, cualquieraPermisoGuard, noAuthGuard, permisoGuard,
  usuarioInternoGuard,
} from './core/guards/auth.guard';

const unavailableScreen = (screen: string, permiso: string) => ({
  path: screen,
  canActivate: [authGuard, usuarioInternoGuard, permisoGuard(permiso)],
  data: { permiso },
  loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
  children: [{
    path: '',
    data: { screen },
    loadComponent: () => import('./modules/modulo-no-disponible/modulo-no-disponible.component').then((m) => m.ModuloNoDisponibleComponent),
  }],
});

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [noAuthGuard],
    loadComponent: () => import('./modules/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'cambiar-clave', canActivate: [authGuard],
    loadComponent: () => import('./modules/cambiar-clave/cambiar-clave.component').then((m) => m.CambiarClaveComponent),
  },
  {
    path: 'recuperar-clave',
    loadComponent: () => import('./modules/recuperar-clave/recuperar-clave.component').then((m) => m.RecuperarClaveComponent),
  },
  {
    path: 'restablecer-clave',
    loadComponent: () => import('./modules/restablecer-clave/restablecer-clave.component').then((m) => m.RestablecerClaveComponent),
  },
  {
    path: 'activar-cuenta',
    loadComponent: () => import('./modules/portal/activar-cuenta/activar-cuenta.component').then((m) => m.ActivarCuentaComponent),
  },
  {
    path: 'portal',
    canActivate: [authGuard, clientePortalGuard],
    loadComponent: () => import('./layout/portal-layout/portal-layout.component').then((m) => m.PortalLayoutComponent),
    children: [
      { path: '', redirectTo: 'procesos', pathMatch: 'full' },
      {
        path: 'procesos',
        loadComponent: () => import('./modules/portal/procesos/procesos-portal.component').then((m) => m.ProcesosPortalComponent),
      },
      {
        path: 'procesos/:numeroOrden',
        loadComponent: () => import('./modules/portal/proceso-detalle/proceso-portal-detalle.component').then((m) => m.ProcesoPortalDetalleComponent),
      },
    ],
  },
  { path: 'portal-cliente', redirectTo: '/portal/procesos', pathMatch: 'full' },
  {
    path: 'solicitud',
    canActivate: [authGuard, usuarioInternoGuard, cualquieraPermisoGuard(['SOLICITUD_REGISTRAR', 'SOLICITUD_EDITAR'])],
    data: { permisos: ['SOLICITUD_REGISTRAR', 'SOLICITUD_EDITAR'] },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{
      path: '',
      loadComponent: () => import('./modules/solicitud/solicitud.component').then((m) => m.SolicitudComponent),
    }],
  },
  {
    path: 'cotizacion',
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('COTIZACION_EMITIR')],
    data: { permiso: 'COTIZACION_EMITIR' },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{
      path: '',
      loadComponent: () => import('./modules/cotizacion/cotizacion.component').then((m) => m.CotizacionComponent),
    }],
  },
  { path: 'versiones-cotizacion', redirectTo: '/cotizacion', pathMatch: 'full' },
  {
    path: 'procesos',
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('PROCESOS_CONSULTAR')],
    data: { permiso: 'PROCESOS_CONSULTAR' },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{
      path: '',
      loadComponent: () => import('./modules/procesos/procesos.component').then((m) => m.ProcesosComponent),
    }],
  },
  {
    path: 'administracion/usuarios', canActivate: [authGuard, usuarioInternoGuard, permisoGuard('USUARIOS_GESTIONAR')],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{ path: '', loadComponent: () => import('./modules/admin/usuarios/usuarios.component').then((m) => m.UsuariosComponent) }],
  },
  {
    path: 'administracion/catalogo',
    canActivate: [authGuard, usuarioInternoGuard, cualquieraPermisoGuard(['CATALOGO_GESTIONAR', 'PRECIOS_GESTIONAR'])],
    data: { permisos: ['CATALOGO_GESTIONAR', 'PRECIOS_GESTIONAR'] },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{ path: '', loadComponent: () => import('./modules/admin/catalogo/catalogo.component').then((m) => m.CatalogoComponent) }],
  },
  {
    path: 'administracion/plantillas',
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('PLANTILLAS_GESTIONAR')],
    data: { permiso: 'PLANTILLAS_GESTIONAR' },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{ path: '', loadComponent: () => import('./modules/admin/plantillas/plantillas.component').then((m) => m.PlantillasComponent) }],
  },
  {
    path: 'administracion/documentos-referencia',
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('DOCUMENTOS_REFERENCIA_GESTIONAR')],
    data: { permiso: 'DOCUMENTOS_REFERENCIA_GESTIONAR' },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{ path: '', loadComponent: () => import('./modules/admin/documentos-referencia/documentos-referencia.component').then((m) => m.DocumentosReferenciaComponent) }],
  },
  {
    path: 'administracion/formulas',
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('FORMULAS_GESTIONAR')],
    data: { permiso: 'FORMULAS_GESTIONAR' },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{ path: '', loadComponent: () => import('./modules/admin/formulas/formulas.component').then((m) => m.FormulasComponent) }],
  },
  {
    path: 'dashboard',
    canActivate: [authGuard, usuarioInternoGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{
      path: '',
      loadComponent: () => import('./modules/dashboardUsuarios/dashboard-usuarios.component').then((m) => m.DashboardUsuariosComponent),
    }],
  },
  {
    path: 'ordenes-analista',
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('OT_BANDEJA')],
    data: { permiso: 'OT_BANDEJA' },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{
      path: '',
      loadComponent: () => import('./modules/bandejas/bandejas.component').then((m) => m.BandejasComponent),
    }],
  },
  { path: 'flujo-tecnico', redirectTo: '/ordenes-analista', pathMatch: 'full' },
  {
    path: 'registro-resultados/:ordenId/:otAnalisisId',
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('RESULTADO_REGISTRAR')],
    data: { permiso: 'RESULTADO_REGISTRAR' },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{
      path: '',
      loadComponent: () => import('./modules/resultados/resultados.component').then((m) => m.ResultadosComponent),
    }],
  },
  { path: 'registro-resultados', redirectTo: '/ordenes-analista', pathMatch: 'full' },
  { path: 'confirmacion-pago', redirectTo: '/procesos', pathMatch: 'full' },
  { path: 'pago-orden', redirectTo: '/procesos', pathMatch: 'full' },
  { path: 'correcciones-tecnicas', redirectTo: '/ordenes-analista', pathMatch: 'full' },
  ...([
    ['autorizacion-informe', 'INFORME_FIRMAR'],
    ['informe-final', 'INFORME_FIRMAR'],
    ['entrega-documental', 'INFORME_FIRMAR'],
    ['auditoria', 'AUDITORIA_CONSULTAR'],
  ] as [string, string][]).map(([screen, permiso]) => unavailableScreen(screen, permiso)),
  { path: '**', redirectTo: '/login' },
];
