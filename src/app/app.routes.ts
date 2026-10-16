import { Routes } from '@angular/router';
import { authGuard, noAuthGuard, permisoGuard, cualquieraPermisoGuard } from './core/guards/auth.guard';

const unavailableScreen = (screen: string, permiso: string) => ({
  path: screen,
  canActivate: [authGuard, permisoGuard(permiso)],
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
    path: 'solicitud',
    canActivate: [authGuard, cualquieraPermisoGuard(['SOLICITUD_REGISTRAR', 'SOLICITUD_EDITAR'])],
    data: { permisos: ['SOLICITUD_REGISTRAR', 'SOLICITUD_EDITAR'] },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{
      path: '',
      loadComponent: () => import('./modules/solicitud/solicitud.component').then((m) => m.SolicitudComponent),
    }],
  },
  {
    path: 'cotizacion',
    canActivate: [authGuard, permisoGuard('COTIZACION_EMITIR')],
    data: { permiso: 'COTIZACION_EMITIR' },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{
      path: '',
      loadComponent: () => import('./modules/cotizacion/cotizacion.component').then((m) => m.CotizacionComponent),
    }],
  },
  { path: 'versiones-cotizacion', redirectTo: '/cotizacion', pathMatch: 'full' },
  {
    path: 'administracion/usuarios', canActivate: [authGuard, permisoGuard('USUARIOS_GESTIONAR')],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{ path: '', loadComponent: () => import('./modules/admin/usuarios/usuarios.component').then((m) => m.UsuariosComponent) }],
  },
  {
    path: 'administracion/catalogo',
    canActivate: [authGuard, cualquieraPermisoGuard(['CATALOGO_GESTIONAR', 'PRECIOS_GESTIONAR'])],
    data: { permisos: ['CATALOGO_GESTIONAR', 'PRECIOS_GESTIONAR'] },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{ path: '', loadComponent: () => import('./modules/admin/catalogo/catalogo.component').then((m) => m.CatalogoComponent) }],
  },
  {
    path: 'administracion/plantillas',
    canActivate: [authGuard, permisoGuard('PLANTILLAS_GESTIONAR')],
    data: { permiso: 'PLANTILLAS_GESTIONAR' },
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{ path: '', loadComponent: () => import('./modules/admin/plantillas/plantillas.component').then((m) => m.PlantillasComponent) }],
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{
      path: '',
      loadComponent: () => import('./modules/dashboardUsuarios/dashboard-usuarios.component').then((m) => m.DashboardUsuariosComponent),
    }],
  },
  ...([
    ['portal-cliente', 'PORTAL_PROPIO'],
    ['confirmacion-pago', 'PAGO_REGISTRAR'],
    ['pago-orden', 'PAGO_REGISTRAR'],
    ['flujo-tecnico', 'OT_BANDEJA'],
    ['ordenes-analista', 'OT_BANDEJA'],
    ['registro-resultados', 'RESULTADO_REGISTRAR'],
    ['autorizacion-informe', 'INFORME_FIRMAR'],
    ['correcciones-tecnicas', 'RESULTADO_REGISTRAR'],
    ['informe-final', 'INFORME_FIRMAR'],
    ['entrega-documental', 'INFORME_FIRMAR'],
    ['auditoria', 'AUDITORIA_CONSULTAR'],
  ] as [string, string][]).map(([screen, permiso]) => unavailableScreen(screen, permiso)),
  { path: '**', redirectTo: '/login' },
];
