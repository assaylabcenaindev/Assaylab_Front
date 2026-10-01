import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';

describe('Destino de credenciales', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [
    provideZonelessChangeDetection(),
    provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(),
    { provide: AuthService, useValue: { getAccessToken: () => 'token-de-prueba' } }
  ] }));
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  for (const [url, autorizado] of [
    ['/api/v1/solicitudes', true], ['/api/v10/solicitudes', false],
    ['https://externo.example.invalid/api/v1/solicitudes', false], ['/img/logo.png', false]
  ] as const) {
    it('limita el encabezado para ' + url, () => {
      TestBed.inject(HttpClient).get(url).subscribe();
      const request = TestBed.inject(HttpTestingController).expectOne(url);
      expect(request.request.headers.has('Authorization')).toBe(autorizado);
      request.flush({});
    });
  }
});
