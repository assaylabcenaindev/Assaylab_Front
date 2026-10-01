import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { catchError, map, of } from 'rxjs';
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService); const router = inject(Router);
  return auth.restaurarSesion().pipe(map((ok) => ok || router.createUrlTree(['/login'])));
};
export const noAuthGuard: CanActivateFn = () =>
  !inject(AuthService).isAuthenticated() || inject(Router).createUrlTree(['/dashboard']);
export const permisoGuard = (permiso: string): CanActivateFn => () => {
  const auth = inject(AuthService); const router = inject(Router);
  return auth.restaurarSesion().pipe(
    map((ok) => ok && auth.tienePermiso(permiso) ? true : router.createUrlTree([ok ? '/dashboard' : '/login'])),
    catchError(() => of(router.createUrlTree(['/login']))));
};
