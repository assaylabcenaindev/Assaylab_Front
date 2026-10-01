import { Routes } from '@angular/router';
import { authGuard, noAuthGuard, permisoGuard } from './core/guards/auth.guard';

const laboratoryScreen = (screen: string) => ({
  path: screen,
  canActivate: [authGuard],
  loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
  children: [{
    path: '',
    data: { screen },
    loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then((m) => m.FlujoLaboratorioComponent),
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
    path: 'solicitud',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{
      path: '',
      loadComponent: () => import('./modules/solicitud/solicitud.component').then((m) => m.SolicitudComponent),
    }],
  },
  {
    path: 'administracion/usuarios', canActivate: [authGuard, permisoGuard('USUARIOS_GESTIONAR')],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [{ path: '', loadComponent: () => import('./modules/admin/usuarios/usuarios.component').then((m) => m.UsuariosComponent) }],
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
  ...[
    'cotizacion', 'portal-cliente', 'versiones-cotizacion', 'confirmacion-pago',
    'pago-orden', 'flujo-tecnico', 'ordenes-analista', 'registro-resultados',
    'autorizacion-informe', 'correcciones-tecnicas', 'informe-final',
    'entrega-documental', 'auditoria',
  ].map(laboratoryScreen),
  { path: '**', redirectTo: '/login' },
];
