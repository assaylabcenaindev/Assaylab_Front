import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { NotificacionesService } from '../../../core/services/notificaciones.service';
import { HeaderComponent } from './header.component';
import { of } from 'rxjs';
import { provideRouter } from '@angular/router';

describe('HeaderComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: AuthService, useValue: { currentUser$: new BehaviorSubject({ nombre: 'Justin', permisos: [] }) } },
        { provide: NotificacionesService, useValue: {
          observar: () => of({ bandeja: { items: [], totalNoLeidas: 0 }, error: false }),
          marcarLeida: () => of(undefined),
        } },
      ],
    });
  });

  it('no muestra contadores de notificaciones ficticios', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.notification-badge')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Justin');
  });

  it('muestra la bandeja real solo a usuarios autorizados', () => {
    const auth = TestBed.inject(AuthService) as unknown as { currentUser$: BehaviorSubject<unknown> };
    auth.currentUser$.next({ nombre: 'Secretaría', permisos: ['NOTIFICACIONES_VER'] });
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[aria-label="Abrir notificaciones"]')).not.toBeNull();
  });
  it('ofrece un solo acceso al perfil, sin meter su texto en el botón de icono', () => {
    const f = TestBed.createComponent(HeaderComponent);
    f.detectChanges();
    const enlace = f.nativeElement.querySelector('a[href="/mi-perfil"]') as HTMLAnchorElement;
    expect(enlace).not.toBeNull();
    expect(enlace.classList.contains('action-btn')).toBeFalse();
    expect(enlace.textContent).toContain('Mi perfil');
    expect(enlace.getAttribute('title')).toBe('Justin');
  });
});
