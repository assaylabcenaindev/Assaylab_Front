import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CAMPOS_INFORME, EtiquetaInformeComponent, posicionarAyuda } from './etiqueta-informe.component';

describe('EtiquetaInformeComponent', () => {
  it('comparte los nombres del informe y explica cada campo con ayuda enfocable', () => {
    TestBed.configureTestingModule({ imports: [EtiquetaInformeComponent], providers: [provideZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(EtiquetaInformeComponent);
    fixture.componentRef.setInput('campo', 'temperaturaRecepcion');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('TEMPERATURA');
    const ayuda = fixture.nativeElement.querySelector('.trigger') as HTMLElement;
    expect(ayuda.tabIndex).toBe(0);
    expect(ayuda.hasAttribute('title')).toBeFalse();
    expect(ayuda.getAttribute('aria-label')).toContain('Ayuda:');
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
    ayuda.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.explicacion').length).toBe(1);
    fixture.componentInstance.ocultar();
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.explicacion')).toBeNull();
  });

  it('mantiene el cuadro dentro del área de la app junto al menú lateral y al borde derecho', () => {
    const limites = { left: 310, right: 1120, top: 85, bottom: 730 };
    const izquierda = posicionarAyuda({ left: 475, right: 499, top: 240, bottom: 264 }, 320, 100, limites);
    expect(izquierda.left).toBeGreaterThanOrEqual(limites.left);
    const derecha = posicionarAyuda({ left: 1090, right: 1114, top: 240, bottom: 264 }, 320, 100, limites);
    expect(derecha.left + 320).toBeLessThanOrEqual(limites.right);
    const abajo = posicionarAyuda({ left: 475, right: 499, top: 690, bottom: 714 }, 320, 100, limites);
    expect(abajo.top).toBeLessThan(690);
    expect(abajo.top + 100).toBeLessThanOrEqual(limites.bottom);
  });

  it('distingue muestra, descripción, declaración, encontrado y planificación', () => {
    expect(CAMPOS_INFORME['matriz'].nombre).toBe('MUESTRA');
    expect(CAMPOS_INFORME['descripcion'].nombre).toBe('DESCRIPCIÓN');
    expect(CAMPOS_INFORME['contenidoDeclarado'].nombre).toBe('CONTENIDO DECLARADO');
    expect(CAMPOS_INFORME['contenidoEncontrado'].nombre).toBe('CONTENIDO ENCONTRADO');
    expect(CAMPOS_INFORME['cantidad'].nombre).toContain('planificación');
    expect(CAMPOS_INFORME['responsableToma'].nombre).toBe('RESPONSABLE');
    for (const dato of Object.values(CAMPOS_INFORME)) expect(dato.ayuda.length).toBeGreaterThan(20);
  });
});
