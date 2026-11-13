import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { FeedbackService } from '../services/feedback.service';

export const ERROR_SILENCIOSO = new HttpContextToken<boolean>(() => false);

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const feedback = inject(FeedbackService);
  const authService = inject(AuthService);
  const esSilencioso = req.context.get(ERROR_SILENCIOSO);
  const esOperacionDeAcceso = [
    '/api/v1/auth/login',
    '/api/v1/auth/refresh',
    '/api/v1/auth/recuperar',
    '/api/v1/auth/restablecer',
    '/api/v1/portal/activar',
  ].some((ruta) => req.url.split('?')[0].endsWith(ruta));

  return next(req).pipe(
    catchError((error: unknown) => {
      let summary;
      let detail = 'Ha ocurrido un error inesperado.';
      let severity: 'error' | 'warn' | 'info' = 'error';

      if (error instanceof HttpErrorResponse) {
        switch (error.status) {
          case 0:
            summary = 'Sin conexión';
            detail = 'No se puede conectar con el servidor.';
            break;
          case 400:
            summary = 'Solicitud inválida';
            detail = formatearDetalle(error) || 'Revisa los datos enviados.';
            severity = 'warn';
            break;
          case 401:
            // Login/refresh/recuperación resuelven el 401 en su servicio o
            // componente. Navegar desde aquí volvería a ejecutar noAuthGuard
            // y podría crear un ciclo infinito de renovación sin cookie.
            if (!esOperacionDeAcceso) authService.finalizarLogout();
            break;
          case 403:
            summary = 'Acceso denegado';
            detail = 'No tienes permisos para esta acción.';
            break;
          case 404:
            summary = 'No encontrado';
            detail = 'El recurso solicitado no existe.';
            severity = 'warn';
            break;
          case 409:
            summary = 'Conflicto';
            detail =
              formatearDetalle(error) ||
              'Conflicto con el estado actual del recurso.';
            severity = 'warn';
            break;
          case 422:
            summary = 'Datos inválidos';
            detail =
              formatearDetalle(error) || 'Algunos campos no son válidos.';
            severity = 'warn';
            break;
          case 500:
            summary = 'Error del servidor';
            detail =
              formatearDetalle(error) ||
              'Ocurrió un problema interno. Intenta más tarde.';
            break;
          case 503:
            summary = 'Conexión temporalmente interrumpida';
            detail = formatearDetalle(error) || 'No se pudo conectar con la base de datos. Vuelve a intentar la acción.';
            severity = 'warn';
            break;
          default:
            summary = `Error ${error.status}`;
            detail = formatearDetalle(error) || error.message || detail;
            break;
        }
      }

      if (summary && !esSilencioso) {
        feedback.show({
          kind: severity === 'warn' ? 'warning' : severity,
          title: summary,
          message: detail,
        });
      }
      return throwError(() => error);
    })
  );
};

function formatearDetalle(error: HttpErrorResponse): string | null {
  if (!error.error) return null;
  if (typeof error.error === 'string') return error.error;
  if (typeof error.error.detail === 'string') return error.error.detail;
  if (typeof error.error.title === 'string') return error.error.title;
  if (typeof error.error.mensaje === 'string') return error.error.mensaje;
  if (error.error.message) return error.error.message;
  if (error.error.errors) {
    if (Array.isArray(error.error.errors)) {
      return error.error.errors.join('\n');
    }
    return Object.values(error.error.errors).flat().join('\n');
  }
  return null;
}
