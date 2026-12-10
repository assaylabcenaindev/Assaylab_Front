import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { AuthService } from '../../core/services/auth.service';
import { NotificacionesService } from '../../core/services/notificaciones.service';
import { MainLayoutComponent } from './main-layout.component';
import { of } from 'rxjs';

describe('MainLayoutComponent', () => {
  let permisos: Set<string>;

  beforeEach(() => {
    permisos = new Set<string>();
    TestBed.configureTestingModule({
      imports: [MainLayoutComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        MessageService,
        { provide: AuthService, useValue: { tienePermiso: (permiso: string) => permisos.has(permiso) } },
        { provide: NotificacionesService, useValue: { observar: () => of({ bandeja: null, error: false }) } },
      ],
    });
  });

  it('muestra catálogo a un usuario que gestiona únicamente precios', () => {
    permisos.add('PRECIOS_GESTIONAR');
    const componente = TestBed.createComponent(MainLayoutComponent).componentInstance;
    expect(componente.filteredMenuItems.some((item) => item.route === '/administracion/catalogo')).toBeTrue();
  });

  it('oculta entradas sin permiso y conserva el dashboard', () => {
    const componente = TestBed.createComponent(MainLayoutComponent).componentInstance;
    expect(componente.filteredMenuItems.map((item) => item.route)).toEqual(['/dashboard']);
  });

  it('muestra auditoría solo cuando el permiso efectivo está disponible', () => {
    ['PAGO_REGISTRAR', 'OT_BANDEJA', 'RESULTADO_REGISTRAR', 'INFORME_REVISAR', 'INFORME_FIRMAR', 'AUDITORIA_CONSULTAR']
      .forEach((permiso) => permisos.add(permiso));
    const componente = TestBed.createComponent(MainLayoutComponent).componentInstance;
    const rutas = componente.filteredMenuItems.map((item) => item.route);
    expect(rutas).not.toContain('/pago-orden');
    expect(rutas).toContain('/ordenes-analista');
    expect(rutas).not.toContain('/registro-resultados');
    expect(rutas).not.toContain('/autorizacion-informe');
    expect(rutas).toContain('/informes');
    expect(rutas).toContain('/auditoria');
  });

  it('muestra el nuevo módulo de plantillas únicamente con su permiso efectivo', () => {
    permisos.add('PLANTILLAS_GESTIONAR');
    const componente = TestBed.createComponent(MainLayoutComponent).componentInstance;
    expect(componente.filteredMenuItems.some((item) => item.route === '/administracion/plantillas')).toBeTrue();
    permisos.clear();
    const sinPermiso = TestBed.createComponent(MainLayoutComponent).componentInstance;
    expect(sinPermiso.filteredMenuItems.some(item => item.route === '/administracion/plantillas')).toBeFalse();
  });

  it('muestra fórmulas únicamente con FORMULAS_GESTIONAR', () => {
    permisos.add('FORMULAS_GESTIONAR');
    const autorizado = TestBed.createComponent(MainLayoutComponent).componentInstance;
    expect(autorizado.filteredMenuItems.some((item) => item.route === '/administracion/formulas')).toBeTrue();
    permisos.clear();
    const sinPermiso = TestBed.createComponent(MainLayoutComponent).componentInstance;
    expect(sinPermiso.filteredMenuItems.some((item) => item.route === '/administracion/formulas')).toBeFalse();
  });

  it('abre y cierra el menú móvil como diálogo accesible y lo cierra al navegar', () => {
    TestBed.overrideProvider(AuthService, { useValue: {
      tienePermiso: () => true, currentUser$: of({ nombre: 'Persona sintética', roles: ['ADMIN'], permisos: [] }),
      isAuthenticated: () => true, logout: () => undefined,
    } });
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    const f = TestBed.createComponent(MainLayoutComponent);
    f.componentInstance.esMovil = true;
    f.componentInstance.sidebarVisible = false;
    f.detectChanges();
    const abrir = f.nativeElement.querySelector('.menu-toggle-btn') as HTMLButtonElement;
    expect(abrir.getAttribute('aria-expanded')).toBe('false');
    abrir.focus();
    abrir.click();
    f.detectChanges();
    const dialogo = f.nativeElement.querySelector('.navigation-dialog') as HTMLDialogElement;
    expect(dialogo.matches(':modal')).toBeTrue();
    expect(abrir.getAttribute('aria-expanded')).toBe('true');
    const enlace = dialogo.querySelector('.nav-link') as HTMLAnchorElement;
    expect(enlace.getAttribute('href')).toBe('/dashboard');
    enlace.click();
    f.detectChanges();
    expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    expect(f.nativeElement.querySelector('.navigation-dialog')).toBeNull();
    expect(document.activeElement).toBe(abrir);
  });

  it('cambia entre escritorio y móvil sin dejar un menú abierto sobre el contenido', () => {
    const f = TestBed.createComponent(MainLayoutComponent);
    f.componentInstance.esMovil = false;
    f.componentInstance.sidebarVisible = true;
    const media = spyOn(window, 'matchMedia').and.returnValue({ matches: true } as MediaQueryList);
    f.componentInstance.ajustarPantalla();
    expect(f.componentInstance.esMovil).toBeTrue();
    expect(f.componentInstance.sidebarVisible).toBeFalse();
    media.and.returnValue({ matches: false } as MediaQueryList);
    f.componentInstance.ajustarPantalla();
    expect(f.componentInstance.sidebarVisible).toBeTrue();
    expect(f.componentInstance.esMovil).toBeFalse();
  });
});
