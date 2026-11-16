import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { catchError, map, of } from 'rxjs';
export const authGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  const auth = inject(AuthService); const router = inject(Router);
  return auth.restaurarSesion().pipe(map((ok) => {
    if (!ok) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    const usuario = auth.getCurrentUser();
    if (usuario?.requiereCambioClave && route.routeConfig?.path !== 'cambiar-clave') {
      return router.createUrlTree(['/cambiar-clave']);
    }
    return true;
  }));
};
export const noAuthGuard: CanActivateFn = () => {
  const auth = inject(AuthService); const router = inject(Router);
  return auth.restaurarSesion().pipe(
    map((ok) => {
      if (!ok) return true;
      return router.createUrlTree([auth.rutaInicial()]);
    }),
    catchError(() => of(true)));
};
export const permisoGuard = (permiso: string): CanActivateFn => () => {
  const auth = inject(AuthService); const router = inject(Router);
  return auth.restaurarSesion().pipe(
    map((ok) => ok && auth.tienePermiso(permiso) ? true : router.createUrlTree([ok ? auth.rutaInicial() : '/login'])),
    catchError(() => of(router.createUrlTree(['/login']))));
};

export const cualquieraPermisoGuard = (permisos: string[]): CanActivateFn => () => {
  const auth = inject(AuthService); const router = inject(Router);
  return auth.restaurarSesion().pipe(
    map((ok) => ok && permisos.some((permiso) => auth.tienePermiso(permiso))
      ? true : router.createUrlTree([ok ? auth.rutaInicial() : '/login'])),
    catchError(() => of(router.createUrlTree(['/login']))));
};

export const clientePortalGuard: CanActivateFn = () => {
  const auth = inject(AuthService); const router = inject(Router);
  return auth.restaurarSesion().pipe(
    map((ok) => ok && auth.tieneAccesoPortal()
      ? true : router.createUrlTree([ok ? auth.rutaInicial() : '/login'])),
    catchError(() => of(router.createUrlTree(['/login']))));
};

export const usuarioInternoGuard: CanActivateFn = () => {
  const auth = inject(AuthService); const router = inject(Router);
  return auth.restaurarSesion().pipe(
    map((ok) => ok && !auth.esClientePortal()
      ? true : router.createUrlTree([ok ? '/portal/procesos' : '/login'])),
    catchError(() => of(router.createUrlTree(['/login']))));
};

export const dashboardGuard: CanActivateFn = () => {
  const auth = inject(AuthService); const router = inject(Router);
  const inicio = auth.rutaInicial();
  return inicio === '/dashboard' ? true : router.createUrlTree([inicio]);
};
