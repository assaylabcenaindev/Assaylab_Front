import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PortalService } from '../../../core/services/portal.service';
import { AuthService } from '../../../core/services/auth.service';
import { ActivarCuentaComponent } from './activar-cuenta.component';

describe('ActivarCuentaComponent', () => {
  let portal: jasmine.SpyObj<PortalService>;
  let auth: jasmine.SpyObj<AuthService>;
  beforeEach(() => {
    portal = jasmine.createSpyObj<PortalService>('PortalService', ['activarCuenta']);
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['logout']);
    TestBed.configureTestingModule({ imports: [ActivarCuentaComponent], providers: [
      provideZonelessChangeDetection(), provideRouter([]), { provide: PortalService, useValue: portal },
      { provide: AuthService, useValue: auth },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ token: 'token-secreto' }) } } },
    ] });
  });
  it('cierra cualquier sesión previa antes de usar el enlace', () => {
    TestBed.createComponent(ActivarCuentaComponent);
    expect(auth.logout).toHaveBeenCalledOnceWith(false);
  });
  it('activa con contraseñas coincidentes y no muestra el token', () => {
    portal.activarCuenta.and.returnValue(of(undefined));
    const fixture = TestBed.createComponent(ActivarCuentaComponent); const componente = fixture.componentInstance;
    componente.formulario.setValue({ nuevaClave: 'ClaveSegura!2026', confirmar: 'ClaveSegura!2026' }); componente.activar(); fixture.detectChanges();
    expect(portal.activarCuenta).toHaveBeenCalledWith('token-secreto', 'ClaveSegura!2026');
    expect(componente.completado).toBeTrue(); expect(fixture.nativeElement.textContent).not.toContain('token-secreto');
  });
  it('usa un mensaje genérico para un enlace rechazado', () => {
    portal.activarCuenta.and.returnValue(throwError(() => ({ status: 400 })));
    const componente = TestBed.createComponent(ActivarCuentaComponent).componentInstance;
    componente.formulario.setValue({ nuevaClave: 'ClaveSegura!2026', confirmar: 'ClaveSegura!2026' }); componente.activar();
    expect(componente.error).toContain('expiró o ya fue utilizado');
  });
});
