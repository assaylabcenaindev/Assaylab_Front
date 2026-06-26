import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { switchMap, take } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';

export interface UserRole {
  id: number;
  nombre: string;
  descripcion: string;
  activo: boolean;
}

export interface UserWithRoles {
  id: number;
  nombre: string;
  apellido: string;
  correo: string;
  activo: boolean;
  roles: UserRole[];
}

@Injectable({
  providedIn: 'root'
})
export class RoleService {
  private apiUrl = `${environment.apiBaseUrl}/api/users`;
  private authService = inject(AuthService);

  constructor(private http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }

  getCurrentUserWithRoles(): Observable<UserWithRoles> {
    return this.authService.currentUser$.pipe(
      take(1),
      switchMap((currentUser: any) => {
        if (!currentUser || !currentUser.id) {
          throw new Error('Usuario no autenticado');
        }

        if (currentUser.roles?.length) {
          return of(this.mapCurrentUserRoles(currentUser));
        }

        return this.getUserWithRoles(currentUser.id);
      })
    );
  }

  getUserWithRoles(userId: number): Observable<UserWithRoles> {
    const headers = this.getAuthHeaders();
    return this.http.get<UserWithRoles>(`${this.apiUrl}/${userId}`, { headers });
  }

  hasRole(user: UserWithRoles, roleName: string): boolean {
    return user.roles.some(role => role.nombre.toLowerCase() === roleName.toLowerCase());
  }

  hasFoodieRole(user: UserWithRoles): boolean {
    return this.hasRole(user, 'foodie');
  }

  hasUserRole(user: UserWithRoles): boolean {
    return this.hasRole(user, 'usuario');
  }

  private mapCurrentUserRoles(currentUser: any): UserWithRoles {
    return {
      id: currentUser.id,
      nombre: currentUser.nombre,
      apellido: currentUser.apellido,
      correo: currentUser.correo,
      activo: currentUser.estaActivo ?? true,
      roles: currentUser.roles.map((roleName: string, index: number) => ({
        id: index + 1,
        nombre: roleName,
        descripcion: roleName,
        activo: true
      }))
    };
  }
}
