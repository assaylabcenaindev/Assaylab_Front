import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, catchError, finalize, map, of, shareReplay, tap, timeout } from 'rxjs';
import { CambioClaveRequest, LoginRequest, LoginResponse, RecuperacionAceptada, UsuarioSesion } from '../models/auth.model';
import { esClientePortal, rutaInicialUsuario, tieneAccesoPortal } from '../routing/ruta-inicial-usuario';

/** Token solo en memoria; la cookie HttpOnly de renovación no se lee desde JavaScript. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly user = new BehaviorSubject<UsuarioSesion | null>(null);
  private accessToken: string | null = null;
  private refreshEnCurso$: Observable<boolean> | null = null;
  readonly currentUser$ = this.user.asObservable();

  constructor() {
    try {
      for (const key of ['access_token', 'refresh_token', 'access_token_expires_at', 'current_user']) {
        localStorage.removeItem(key);
      }
    } catch {
      // El almacenamiento bloqueado no debe impedir mostrar el acceso cerrado.
    }
  }

  login(credentials: LoginRequest): Observable<UsuarioSesion> {
    return this.http.post<LoginResponse>('/api/v1/auth/login', credentials, { withCredentials: true }).pipe(
      tap((respuesta) => this.establecerSesion(respuesta)), map((respuesta) => respuesta.usuario));
  }
  restaurarSesion(): Observable<boolean> { return this.isAuthenticated() ? of(true) : this.renovarSesion(); }
  renovarSesion(): Observable<boolean> {
    if (this.refreshEnCurso$) return this.refreshEnCurso$;
    const renovacion$ = this.http.post<LoginResponse>('/api/v1/auth/refresh', {}, { withCredentials: true }).pipe(
      timeout(20000),
      tap((respuesta) => this.establecerSesion(respuesta)), map(() => true),
      catchError(() => { this.limpiarSesion(); return of(false); }),
      finalize(() => { this.refreshEnCurso$ = null; }),
      shareReplay({ bufferSize: 1, refCount: false }));
    this.refreshEnCurso$ = renovacion$;
    return renovacion$;
  }
  getAccessToken(): string | null { return this.accessToken; }
  getCurrentUser(): UsuarioSesion | null { return this.user.value; }
  isAuthenticated(): boolean { return this.accessToken !== null && this.user.value !== null; }
  tienePermiso(permiso: string): boolean { return this.user.value?.permisos.includes(permiso) ?? false; }
  tieneAccesoPortal(): boolean { return tieneAccesoPortal(this.user.value); }
  esClientePortal(): boolean { return esClientePortal(this.user.value); }
  rutaInicial(): string { return rutaInicialUsuario(this.user.value); }
  cargarUsuario(): Observable<UsuarioSesion> { return this.http.get<UsuarioSesion>('/api/v1/auth/me', { withCredentials: true }).pipe(tap((usuario) => this.user.next(usuario))); }
  cambiarClave(solicitud: CambioClaveRequest): Observable<void> {
    return this.http.post<void>('/api/v1/auth/cambiar-clave', solicitud, { withCredentials: true }).pipe(tap(() => {
      const usuario = this.user.value; if (usuario) this.user.next({ ...usuario, requiereCambioClave: false });
    }));
  }
  solicitarRecuperacion(email: string): Observable<RecuperacionAceptada> {
    return this.http.post<RecuperacionAceptada>('/api/v1/auth/recuperar', { email });
  }
  restablecerClave(token: string, nuevaClave: string): Observable<void> {
    return this.http.post<void>('/api/v1/auth/restablecer', { token, nuevaClave });
  }
  logout(redirigir = true): void {
    this.http.post('/api/v1/auth/logout', {}, { withCredentials: true }).pipe(catchError(() => of(undefined))).subscribe({ complete: () => this.finalizarLogout(redirigir) });
  }
  finalizarLogout(redirigir = true): void { this.limpiarSesion(); if (redirigir) void this.router.navigate(['/login']); }
  private establecerSesion(respuesta: LoginResponse): void { this.accessToken = respuesta.accessToken; this.user.next(respuesta.usuario); }
  private limpiarSesion(): void { this.accessToken = null; this.user.next(null); }
}
