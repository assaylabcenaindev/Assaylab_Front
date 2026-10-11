import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { catchError, map, of } from 'rxjs';
export const authGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const auth = inject(AuthService); const router = inject(Router);
  return auth.restaurarSesion().pipe(map((ok) => {
    if (!ok) return router.createUrlTree(['/login']);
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
      return router.createUrlTree([auth.getCurrentUser()?.requiereCambioClave ? '/cambiar-clave' : '/dashboard']);
    }),
    catchError(() => of(true)));
};
export const permisoGuard = (permiso: string): CanActivateFn => () => {
  const auth = inject(AuthService); const router = inject(Router);
  return auth.restaurarSesion().pipe(
    map((ok) => ok && auth.tienePermiso(permiso) ? true : router.createUrlTree([ok ? '/dashboard' : '/login'])),
    catchError(() => of(router.createUrlTree(['/login']))));
};

export const cualquieraPermisoGuard = (permisos: string[]): CanActivateFn => () => {
  const auth = inject(AuthService); const router = inject(Router);
  return auth.restaurarSesion().pipe(
    map((ok) => ok && permisos.some((permiso) => auth.tienePermiso(permiso))
      ? true : router.createUrlTree([ok ? '/dashboard' : '/login'])),
    catchError(() => of(router.createUrlTree(['/login']))));
};
