import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('renderiza el contenedor de rutas', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).not.toBeNull();
  });

  it('muestra la preparación de sesión hasta que se activa una pantalla', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Preparando tu sesión');
    (fixture.componentInstance as unknown as { pantallaLista: { set(valor: boolean): void } }).pantallaLista.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.inicio-sesion')).toBeNull();
  });

  it('acepta coma o punto decimal en los campos marcados antes de actualizar el formulario', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const campo = document.createElement('input');
    campo.setAttribute('data-decimal', '');
    document.body.append(campo);
    try {
      campo.value = '12,34';
      campo.dispatchEvent(new Event('input', { bubbles: true }));
      expect(campo.value).toBe('12.34');
      campo.value = '12.34';
      campo.dispatchEvent(new Event('input', { bubbles: true }));
      expect(campo.value).toBe('12.34');
    } finally {
      campo.remove();
      fixture.destroy();
    }
  });
});
