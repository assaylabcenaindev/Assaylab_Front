import { CommonModule } from '@angular/common';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BloqueoDesplazamientoDialogos, DialogoAccesibleDirective } from './dialogo-accesible.directive';

@Component({
  standalone: true, imports: [CommonModule, DialogoAccesibleDirective],
  template: `<button id="abrir-prueba" (click)="abierto = true">Abrir</button>
    <div style="transform:translateZ(0);overflow:hidden;height:20px">
      <dialog *ngIf="abierto" appDialogoAccesible (dialogoCerrar)="abierto = false" aria-label="Detalle sintético"
        style="position:fixed;inset:0;margin:auto;width:min(500px,calc(100% - 32px));max-height:calc(100dvh - 32px)">
        <button autofocus>Cerrar</button><p>Datos sintéticos de solo lectura.</p>
      </dialog>
    </div>`,
})
class DialogoPruebaComponent { abierto = false; }

describe('DialogoAccesibleDirective', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [DialogoPruebaComponent], providers: [provideZonelessChangeDetection()] }));

  it('usa la capa modal nativa incluso dentro de un contenedor transformado y recortado', () => {
    const f = TestBed.createComponent(DialogoPruebaComponent);
    f.detectChanges();
    const boton = f.nativeElement.querySelector('#abrir-prueba') as HTMLButtonElement;
    boton.focus();
    boton.click();
    f.detectChanges();
    const dialogo = f.nativeElement.querySelector('dialog') as HTMLDialogElement;
    expect(dialogo.matches(':modal')).toBeTrue();
    expect(document.body.style.overflow).toBe('hidden');
    const rect = dialogo.getBoundingClientRect();
    expect(rect.top).toBeGreaterThanOrEqual(0);
    expect(rect.bottom).toBeLessThanOrEqual(window.innerHeight);
    expect(dialogo.contains(document.activeElement)).toBeTrue();
    dialogo.dispatchEvent(new Event('cancel', { cancelable: true }));
    f.detectChanges();
    expect(f.nativeElement.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(boton);
  });

  it('cierra al pulsar el fondo y restaura el desplazamiento al destruirse', () => {
    const anterior = document.body.style.overflow;
    const f = TestBed.createComponent(DialogoPruebaComponent);
    f.componentInstance.abierto = true;
    f.detectChanges();
    const dialogo = f.nativeElement.querySelector('dialog') as HTMLDialogElement;
    dialogo.dispatchEvent(new MouseEvent('click', { clientX: -10, clientY: -10, bubbles: true }));
    f.detectChanges();
    expect(f.componentInstance.abierto).toBeFalse();
    expect(document.body.style.overflow).toBe(anterior);
  });

  it('no libera el bloqueo de otra ventana y cada liberación es idempotente', () => {
    const anterior = document.body.style.overflow;
    const bloqueo = TestBed.inject(BloqueoDesplazamientoDialogos);
    const liberar1 = bloqueo.adquirir();
    const liberar2 = bloqueo.adquirir();
    liberar1(); liberar1();
    expect(document.body.style.overflow).toBe('hidden');
    liberar2();
    expect(document.body.style.overflow).toBe(anterior);
  });
});
