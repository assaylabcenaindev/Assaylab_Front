import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { LoginRequest, User } from '../models/auth.model';

/** Acceso cerrado hasta integrar el contrato de identidad en T-003. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly user = new BehaviorSubject<User | null>(null);
  readonly currentUser$ = this.user.asObservable();
  readonly disponible = false;

  constructor() {
    try {
      for (const key of ['access_token', 'refresh_token', 'access_token_expires_at', 'current_user']) {
        localStorage.removeItem(key);
      }
    } catch {
      // El almacenamiento bloqueado no debe impedir mostrar el acceso cerrado.
    }
  }

  login(_credentials: LoginRequest): Observable<never> {
    return throwError(() => new Error('El acceso estará disponible al integrar la autenticación.'));
  }
  getAccessToken(): string | null { return null; }
  getCurrentUser(): User | null { return null; }
  isAuthenticated(): boolean { return false; }
  getUserInfo(): Observable<User> {
    return throwError(() => new Error('No hay una sesión autenticada.'));
  }
  logout(): void {
    this.user.next(null);
    void this.router.navigate(['/login']);
  }
}
