import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { MiPerfilComponent } from './mi-perfil.component';

describe('MiPerfilComponent', () => {
  const usuario = { id: 'u-1', nombre: 'Persona sintética', email: 'anterior@example.test', roles: ['CLIENTE'], permisos: ['PORTAL_PROPIO'], requiereCambioClave: false };
  let auth: { getCurrentUser: jasmine.Spy; rutaInicial: jasmine.Spy; actualizarPerfil: jasmine.Spy; solicitarReingreso: jasmine.Spy };
  beforeEach(() => {
    auth = jasmine.createSpyObj('AuthService', ['getCurrentUser', 'rutaInicial', 'actualizarPerfil', 'solicitarReingreso']);
    auth.getCurrentUser.and.returnValue(usuario);
    auth.rutaInicial.and.returnValue('/portal/procesos');
    auth.actualizarPerfil.and.returnValue(of({ usuario, requiereReingreso: false }));
    TestBed.configureTestingModule({ imports: [MiPerfilComponent], providers: [
      provideZonelessChangeDetection(), provideRouter([]), { provide: AuthService, useValue: auth },
    ] });
  });
  it('muestra el perfil propio y explica la conservación del historial', () => {
    const f = TestBed.createComponent(MiPerfilComponent);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Las solicitudes, cotizaciones e informes anteriores no se reescriben');
    expect(f.componentInstance.formulario.controls.email.value).toBe(usuario.email);
  });
  it('actualiza solo el nombre sin inventar un cambio de contraseña ni cerrar la sesión', () => {
    const c = TestBed.createComponent(MiPerfilComponent).componentInstance;
    c.formulario.patchValue({ nombre: 'Nombre actual', claveActual: 'SoloEnMemoria!2026' });
    c.guardar();
    expect(auth.actualizarPerfil).toHaveBeenCalledWith({ nombre: 'Nombre actual', email: usuario.email, claveActual: 'SoloEnMemoria!2026' });
    expect(auth.solicitarReingreso).not.toHaveBeenCalled();
    expect(c.formulario.controls.claveActual.value).toBe('');
  });
  it('pide reingreso cuando el servidor confirma el cambio de correo', () => {
    const c = TestBed.createComponent(MiPerfilComponent).componentInstance;
    auth.actualizarPerfil.and.returnValue(of({ usuario: { ...usuario, email: 'nuevo@example.test' }, requiereReingreso: true }));
    c.formulario.patchValue({ email: 'nuevo@example.test', claveActual: 'SoloEnMemoria!2026' });
    c.guardar();
    expect(auth.solicitarReingreso).toHaveBeenCalled();
  });
  it('no envía contraseñas nuevas sin confirmación y conserva los datos no secretos ante un rechazo', () => {
    const c = TestBed.createComponent(MiPerfilComponent).componentInstance;
    c.cambiarContrasena = true;
    c.formulario.patchValue({ claveActual: 'SoloEnMemoria!2026', nuevaClave: 'NuevaSintetica!2026', confirmar: 'Distinta' });
    c.guardar();
    expect(auth.actualizarPerfil).not.toHaveBeenCalled();
    c.formulario.patchValue({ confirmar: 'NuevaSintetica!2026', email: 'nuevo@example.test' });
    auth.actualizarPerfil.and.returnValue(throwError(() => ({ error: { errors: { email: ['Correo duplicado.'] } } })));
    c.guardar();
    expect(c.error).toContain('Correo duplicado');
    expect(c.formulario.controls.email.value).toBe('nuevo@example.test');
    expect(c.formulario.controls.nuevaClave.value).toBe('');
    expect(auth.solicitarReingreso).not.toHaveBeenCalled();
  });
});
