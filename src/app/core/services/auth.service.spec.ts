import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';
import { authGuard } from '../guards/auth.guard';

describe('Acceso cerrado previo a identidad', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideRouter([])] }));
  it('descarta la sesión persistente anterior', () => {
    localStorage.setItem('access_token', 'sesion-anterior');
    localStorage.setItem('refresh_token', 'sesion-anterior');
    localStorage.setItem('dato-ajeno', 'conservar');
    const service = TestBed.inject(AuthService);
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.getAccessToken()).toBeNull();
    expect(localStorage.getItem('access_token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
    expect(localStorage.getItem('dato-ajeno')).toBe('conservar');
    localStorage.removeItem('dato-ajeno');
  });
  it('rechaza cualquier login sin fabricar un usuario', () => {
    const service = TestBed.inject(AuthService);
    service.login({ email: 'prueba@example.invalid', password: 'prueba' }).subscribe({
      next: () => fail('No debe iniciar sesión'),
      error: () => expect(service.getCurrentUser()).toBeNull()
    });
  });
  it('redirige las rutas protegidas al acceso', () => {
    const result = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));
    expect(result instanceof UrlTree).toBeTrue();
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login');
  });
});
