import { DOCUMENT } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

/** Limita las credenciales al origen y prefijo exacto de la API. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const baseUri = inject(DOCUMENT).baseURI;
  const api = new URL(environment.apiBaseUrl, baseUri);
  const target = new URL(req.url, baseUri);
  const path = api.pathname.replace(/\/$/, '');
  const esApi = target.origin === api.origin &&
    (target.pathname === path || target.pathname.startsWith(path + '/'));
  const token = inject(AuthService).getAccessToken();
  return next(esApi && token ? req.clone({ setHeaders: { Authorization: 'Bearer ' + token } }) : req);
};
