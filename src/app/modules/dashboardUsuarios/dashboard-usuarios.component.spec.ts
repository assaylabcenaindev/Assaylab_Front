import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { DashboardUsuariosComponent } from './dashboard-usuarios.component';

describe('DashboardUsuariosComponent', () => {
  it('muestra acciones reales sin métricas internas de roles o permisos', () => {
    TestBed.configureTestingModule({
      imports: [DashboardUsuariosComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            getCurrentUser: () => ({ nombre: 'Justin' }),
            tienePermiso: (permiso: string) => permiso === 'SOLICITUD_REGISTRAR',
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(DashboardUsuariosComponent);
    fixture.detectChanges();
    const contenido = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(contenido).toContain('Crear solicitud');
    expect(contenido).toContain('¿Qué necesitas hacer?');
    expect(contenido).not.toContain('funciones habilitadas');
    expect(contenido).not.toContain('Roles activos');
    expect(contenido).not.toContain('Permisos otorgados');
  });
});
