import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { DATE_PIPE_DEFAULT_OPTIONS, registerLocaleData } from '@angular/common';
import localeEsEc from '@angular/common/locales/es-EC';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';

registerLocaleData(localeEsEc);

export const appConfig: ApplicationConfig = {
  providers: [
    // Formato global de fechas de la aplicación: DD-MM-AAAA.
    { provide: LOCALE_ID, useValue: 'es-EC' },
    { provide: DATE_PIPE_DEFAULT_OPTIONS, useValue: { format: 'dd-MM-yyyy' } },
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(
      withFetch(),
      // La respuesta recorre la cadena en sentido inverso: auth debe procesar 401
      // (refresh y reintento) antes de que el manejador global cierre la sesión.
      withInterceptors([errorInterceptor, authInterceptor])
    ),
    provideAnimationsAsync()
  ]
};
