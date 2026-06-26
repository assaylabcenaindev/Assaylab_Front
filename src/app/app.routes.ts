import { Routes } from '@angular/router';
import { authGuard, noAuthGuard } from './core/guards/auth.guard';
import { foodieGuard } from './core/guards/foodie.guard';

export const routes: Routes = [
  // Ruta raíz - redirigir según el estado de autenticación
  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full'
  },
  // Rutas públicas (sin layout) - solo para usuarios NO autenticados
  {
    path: 'login',
    canActivate: [noAuthGuard],
    loadComponent: () => import('./modules/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    canActivate: [noAuthGuard],
    loadComponent: () => import('./modules/register/register.component').then(m => m.RegisterComponent)
  },
  // Rutas principales que usan MainLayout - solo para usuarios autenticados
  {
    path: 'solicitud',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/solicitud/solicitud.component').then(m => m.SolicitudComponent)
      }
    ]
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/dashboardUsuarios/dashboard-usuarios.component').then(m => m.DashboardUsuariosComponent)
      }
    ]
  },
  {
    path: 'cotizacion',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'cotizacion' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'portal-cliente',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'portal-cliente' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'versiones-cotizacion',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'versiones-cotizacion' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'confirmacion-pago',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'confirmacion-pago' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'pago-orden',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'pago-orden' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'flujo-tecnico',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'flujo-tecnico' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'ordenes-analista',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'ordenes-analista' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'registro-resultados',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'registro-resultados' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'autorizacion-informe',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'autorizacion-informe' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'correcciones-tecnicas',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'correcciones-tecnicas' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'informe-final',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'informe-final' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'entrega-documental',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'entrega-documental' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'auditoria',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        data: { screen: 'auditoria' },
        loadComponent: () => import('./modules/flujo-laboratorio/flujo-laboratorio.component').then(m => m.FlujoLaboratorioComponent)
      }
    ]
  },
  {
    path: 'usuarios',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/dashboardUsuarios/dashboard-usuarios.component').then(m => m.DashboardUsuariosComponent)
      }
    ]
  },
  {
    path: 'restaurantes',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/restaurante-router/restaurante-router.component')
          .then(m => m.RestauranteRouterComponent)
      },
      {
        path: 'info',
        loadComponent: () => import('./modules/inforolrestaurante/info-rol-restaurante.component')
          .then(m => m.InfoRolRestauranteComponent)
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./modules/dashboard-restaurante/dashboard-restaurante.component')
          .then(m => m.DashboardRestauranteComponent)
      }
    ]
  },
  {
    path: 'configuracion',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/dashboardUsuarios/dashboard-usuarios.component').then(m => m.DashboardUsuariosComponent)
      }
    ]
  },
  {
    path: 'foodies',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/formularioFoodie/formulario-foodie.component').then(m => m.FormularioFoodieComponent)
      }
    ]
  },
  {
    path: 'formulario-foodie',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/formularioFoodie/formulario-foodie.component').then(m => m.FormularioFoodieComponent)
      }
    ]
  },
  {
    path: 'dashboard-foodie',
    canActivate: [authGuard, foodieGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/dashboardFoodie/dashboard-foodie.component').then(m => m.DashboardFoodieComponent)
      }
    ]
  },
  {
    path: 'beneficios',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/dashboardUsuarios/dashboard-usuarios.component').then(m => m.DashboardUsuariosComponent)
      }
    ]
  },
  {
    path: 'cuenta',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/dashboardUsuarios/dashboard-usuarios.component').then(m => m.DashboardUsuariosComponent)
      }
    ]
  },
  {
    path: 'admincore',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./modules/admincore/admincore.component').then(m => m.AdmincoreComponent)
      },
      {
        path: 'analytics',
        loadComponent: () => import('./modules/admincore/analytics-dashboard/analytics-dashboard.component').then(m => m.AnalyticsDashboardComponent)
      },
      {
        path: 'usuarios',
        loadComponent: () => import('./modules/admincore/usuarios-manager/usuarios-manager.component').then(m => m.UsuariosManagerComponent)
      },
      {
        path: 'roles',
        loadComponent: () => import('./modules/admincore/roles-manager/roles-manager.component').then(m => m.RolesManagerComponent)
      }
    ]
  },
  // Ruta comodín - redirigir a login
  {
    path: '**',
    redirectTo: '/login'
  }
];
