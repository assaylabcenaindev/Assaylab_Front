import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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

  it('no muestra módulos futuros como si estuvieran disponibles', () => {
    ['PAGO_REGISTRAR', 'OT_BANDEJA', 'RESULTADO_REGISTRAR', 'INFORME_REVISAR', 'INFORME_FIRMAR', 'AUDITORIA_CONSULTAR']
      .forEach((permiso) => permisos.add(permiso));
    const componente = TestBed.createComponent(MainLayoutComponent).componentInstance;
    const rutas = componente.filteredMenuItems.map((item) => item.route);
    expect(rutas).not.toContain('/pago-orden');
    expect(rutas).toContain('/ordenes-analista');
    expect(rutas).not.toContain('/registro-resultados');
    expect(rutas).not.toContain('/autorizacion-informe');
    expect(rutas).toContain('/informes');
    expect(rutas).not.toContain('/auditoria');
  });

  it('muestra la administración de plantillas solo con su permiso', () => {
    permisos.add('PLANTILLAS_GESTIONAR');
    const componente = TestBed.createComponent(MainLayoutComponent).componentInstance;
    expect(componente.filteredMenuItems.some((item) => item.route === '/administracion/plantillas')).toBeTrue();

    permisos.delete('PLANTILLAS_GESTIONAR');
    expect(componente.filteredMenuItems.some((item) => item.route === '/administracion/plantillas')).toBeFalse();
  });

  it('muestra fórmulas únicamente con FORMULAS_GESTIONAR', () => {
    permisos.add('FORMULAS_GESTIONAR');
    const componente = TestBed.createComponent(MainLayoutComponent).componentInstance;
    expect(componente.filteredMenuItems.some((item) => item.route === '/administracion/formulas')).toBeTrue();
    permisos.clear();
    expect(componente.filteredMenuItems.some((item) => item.route === '/administracion/formulas')).toBeFalse();
  });
});
