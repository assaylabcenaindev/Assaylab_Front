import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { FechaInputComponent } from './fecha-input.component';
import { FechaDocumentalComponent } from './fecha-documental.component';
import { OrganolepticosEditorComponent } from './organolepticos-editor.component';
import { DashboardUsuariosComponent } from '../modules/dashboardUsuarios/dashboard-usuarios.component';
import { AuthService } from '../core/services/auth.service';

@Component({
  standalone: true,
  imports: [FormsModule, FechaDocumentalComponent, OrganolepticosEditorComponent],
  template: `
    <main class="modulo-legado">
      <h1>Título <span>compuesto</span></h1><h2>Subtítulo</h2><h3>Sección</h3>
      <h4>Grupo</h4><h5>Detalle</h5><h6>Encabezado</h6>
      <p class="eyebrow">Contexto</p><strong class="app-title">Título sin etiqueta h</strong>
      <nav class="tabs"><button type="button">Sección</button><button type="button" class="activo" aria-pressed="true">Sección activa</button></nav>
      <div role="heading" aria-level="2">Título accesible</div>
      <label>Dato <input value="Texto sintético" placeholder="Ejemplo"></label>
      <label>Solo lectura <input readonly value="Conservado"></label>
      <label>Deshabilitado <input disabled value="Conservado"></label>
      <label>Correo <input type="email" value="sintetico@example.test"></label>
      <label>Número <input type="number" value="15"></label>
      <label>Clave <input type="password" value="sintetica"></label>
      <label>Descripción <textarea placeholder="Ayuda">Texto sintético</textarea></label>
      <label>Selección <select><option selected>Dato sintético</option></select></label>
      <label>Archivo <input type="file"></label>
      <div contenteditable="true" role="textbox">Texto sintético</div>
      <output>15</output>
      <fieldset><legend>Características</legend><p>Texto de apoyo</p></fieldset>
      <table><thead><tr><th>Columna</th></tr></thead><tbody><tr><td>Dato</td></tr></tbody></table>
      <dl><dt>Etiqueta</dt><dd>Dato</dd></dl>
      <details><summary>Más información</summary>Detalle</details>
      <span class="error" role="alert">Error sintético</span><span class="aviso">Advertencia sintética</span>
      <button type="button" class="primario">Guardar</button><button type="button" class="peligro">Eliminar</button>
      <app-fecha-documental [ngModel]="'2026-12-07'" etiqueta="Fecha sintética"></app-fecha-documental>
      <app-organolepticos-editor [ngModel]="organolepticos"></app-organolepticos-editor>
    </main>`,
  // Simula los colores locales contradictorios que el estándar debe neutralizar.
  styles: [`
    .modulo-legado h1, h2, h3, h4, h5, h6, th, dt, label { color: #26334c; }
    h1 span { color: #526650; }
    .modulo-legado input, .modulo-legado select, .modulo-legado textarea,
    input:focus, input[readonly], input:disabled, [role="textbox"] { color: #246f24; }
    .error { color: #b42318; } .aviso { color: #8b5b00; }
    button { background: #246f24; color: white; } .peligro { background: #b42318; }
    .tabs button:not(.activo) { background: white; }
  `],
})
class ModuloColoresPrueba {
  organolepticos = { color: 'Característico' };
}

/** Pruebas DOM/CSS de componentes con datos sintéticos; sin navegar en la aplicación. */
describe('Estándar global de colores', () => {
  beforeEach(() => TestBed.configureTestingModule({
    imports: [ModuloColoresPrueba, DashboardUsuariosComponent],
    providers: [provideZonelessChangeDetection(), provideRouter([]),
      { provide: AuthService, useValue: {
        getCurrentUser: () => ({ nombre: 'Persona sintética', roles: ['ADMIN'] }),
        tienePermiso: () => true, tieneRol: () => true,
      } }],
  }));

  const color = (elemento: Element) => getComputedStyle(elemento).color;

  it('aplica el mismo verde a títulos, subtítulos, etiquetas y encabezados pese a estilos locales', () => {
    const f = TestBed.createComponent(ModuloColoresPrueba); f.detectChanges();
    for (const e of f.nativeElement.querySelectorAll('h1,h2,h3,h4,h5,h6,h1 span,.eyebrow,.app-title,[role=heading],label,legend,dt,thead th,summary'))
      expect(color(e)).withContext(e.outerHTML).toBe('rgb(36, 111, 36)');
  });

  it('mantiene en negro valores escritos, seleccionados, de solo lectura y deshabilitados', () => {
    const f = TestBed.createComponent(ModuloColoresPrueba); f.detectChanges();
    for (const e of f.nativeElement.querySelectorAll('input,textarea,select,option,[role=textbox],output'))
      expect(color(e)).withContext(e.outerHTML).toBe('rgb(0, 0, 0)');
  });

  it('no cambia al verde el dato al recibir foco ni al editarlo', () => {
    const f = TestBed.createComponent(ModuloColoresPrueba); f.detectChanges();
    const input = f.nativeElement.querySelector('input') as HTMLInputElement;
    input.focus(); input.value = 'Nuevo dato'; input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(color(input)).toBe('rgb(0, 0, 0)');
    expect(getComputedStyle(input).webkitTextFillColor).toBe('rgb(0, 0, 0)');
  });

  it('distingue los placeholders del texto ingresado', () => {
    const f = TestBed.createComponent(ModuloColoresPrueba); f.detectChanges();
    for (const e of f.nativeElement.querySelectorAll('input[placeholder],textarea[placeholder]')) {
      expect(getComputedStyle(e, '::placeholder').color).toBe('rgb(102, 102, 102)');
      expect(color(e)).toBe('rgb(0, 0, 0)');
    }
  });

  it('incluye el valor y las listas del selector de fechas y los parámetros organolépticos', async () => {
    const f = TestBed.createComponent(ModuloColoresPrueba); f.detectChanges();
    await f.whenStable(); f.detectChanges();
    await f.whenStable(); f.detectChanges();
    const fecha = f.nativeElement.querySelector('.fecha-boton') as HTMLButtonElement;
    expect(fecha.textContent).withContext(JSON.stringify({
      documental: f.debugElement.query(By.directive(FechaDocumentalComponent)).componentInstance.valor,
      entrada: f.debugElement.query(By.directive(FechaInputComponent)).componentInstance.valor,
    })).toContain('07-12-2026');
    expect(color(fecha)).toBe('rgb(0, 0, 0)');
    fecha.click(); f.detectChanges();
    expect(color(f.nativeElement.querySelector('dialog .app-title'))).toBe('rgb(36, 111, 36)');
    for (const e of f.nativeElement.querySelectorAll('app-fecha-documental select,app-organolepticos-editor select'))
      expect(color(e)).toBe('rgb(0, 0, 0)');
    (f.nativeElement.querySelector('dialog') as HTMLDialogElement).close();
  });

  it('conserva la semántica de errores, advertencias y el texto blanco de acciones', () => {
    const f = TestBed.createComponent(ModuloColoresPrueba); f.detectChanges();
    expect(color(f.nativeElement.querySelector('.error'))).toBe('rgb(180, 35, 24)');
    expect(color(f.nativeElement.querySelector('.aviso'))).toBe('rgb(139, 91, 0)');
    for (const e of f.nativeElement.querySelectorAll('.modulo-legado > button'))
      expect(color(e)).toBe('rgb(255, 255, 255)');
  });

  it('unifica títulos de pestañas sin poner texto verde sobre el botón verde activo', () => {
    const f = TestBed.createComponent(ModuloColoresPrueba); f.detectChanges();
    expect(color(f.nativeElement.querySelector('nav button:not(.activo)'))).toBe('rgb(36, 111, 36)');
    expect(color(f.nativeElement.querySelector('nav button.activo'))).toBe('rgb(255, 255, 255)');
  });

  it('usa verde claro en el título del dashboard sobre el fondo oscuro, sin alterar la imagen', () => {
    const f = TestBed.createComponent(DashboardUsuariosComponent); f.detectChanges();
    for (const e of f.nativeElement.querySelectorAll('.hero-title,.hero-title span'))
      expect(color(e)).toBe('rgb(185, 223, 179)');
    expect(f.nativeElement.querySelector('img.hero-image')).not.toBeNull();
  });
});
