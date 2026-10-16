import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';
import { catchError, switchMap, throwError } from 'rxjs';

/** Limita las credenciales al origen y prefijo exacto de la API. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const baseUri = inject(DOCUMENT).baseURI;
  const api = new URL(environment.apiBaseUrl, baseUri);
  const target = new URL(req.url, baseUri);
  const path = api.pathname.replace(/\/$/, '');
  const esApi = target.origin === api.origin &&
    (target.pathname === path || target.pathname.startsWith(path + '/'));
  const auth = inject(AuthService);
  const token = auth.getAccessToken();
  const esRenovacion = target.pathname.endsWith('/auth/refresh') || target.pathname.endsWith('/auth/login');
  const esActivacion = target.pathname.endsWith('/portal/activar');
  const conToken = esApi && token && !esActivacion ? req.clone({ setHeaders: { Authorization: 'Bearer ' + token } }) : req;
  return next(conToken).pipe(catchError((error: unknown) => {
    if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !esApi || esRenovacion || esActivacion || req.headers.has('X-AssayLab-Reintentado')) {
      return throwError(() => error);
    }
    return auth.renovarSesion().pipe(switchMap((renovado) => {
      if (!renovado) return throwError(() => error);
      const renovadoToken = auth.getAccessToken();
      return next(req.clone({ setHeaders: {
        'X-AssayLab-Reintentado': '1', ...(renovadoToken ? { Authorization: 'Bearer ' + renovadoToken } : {}),
      } }));
    }));
  }));
};
