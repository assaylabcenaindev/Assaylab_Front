import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { MainLayoutComponent } from '../layout/main-layout/main-layout.component';
import { AuditoriaComponent } from '../modules/auditoria/auditoria.component';
import { AuthService } from '../core/services/auth.service';
import { NotificacionesService } from '../core/services/notificaciones.service';

/** Pruebas DOM/CSS con viewports aislados y datos sintéticos; sin navegar ni capturar la aplicación. */
describe('Distribución responsive del shell y auditoría', () => {
  let layout: ComponentFixture<MainLayoutComponent>;
  let auditoria: ComponentFixture<AuditoriaComponent>;
  const usuario = { id: 'sintetico', nombre: 'Persona sintética con nombre especialmente extenso para probar el espacio disponible', email: 'persona-sintetica@example.test', roles: ['ADMIN'], permisos: [] };
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MainLayoutComponent, AuditoriaComponent],
      providers: [provideZonelessChangeDetection(), provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: AuthService, useValue: { currentUser$: of(usuario), tienePermiso: () => true, isAuthenticated: () => true, getCurrentUser: () => usuario, logout: () => undefined } },
        { provide: NotificacionesService, useValue: { observar: () => of({ bandeja: { items: [], totalNoLeidas: 0 }, error: false }) } }],
    });
    layout = TestBed.createComponent(MainLayoutComponent);
    auditoria = TestBed.createComponent(AuditoriaComponent);
    auditoria.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url === '/api/v1/auditoria/eventos').flush({ items: [{
      id: 'evento-sintetico', ocurridoEn: '2026-12-01T02:30:00Z', actorNombre: usuario.nombre,
      actorEmail: 'correo-extraordinariamente-largo-para-pruebas-responsive@example.test', rol: 'ROL_REVISION_SINTETICA',
      accion: 'MODIFICACION', tipoEntidad: 'Solicitud', entidadId: 'identificador-sintetico-de-registro-con-longitud-extra', resultado: 'OK',
    }], siguiente: null });
    http.expectOne(r => r.url === '/api/v1/auditoria/resumen').flush({ total: 1, exitosos: 1, rechazados: 0, actores: 1 });
    http.expectOne('/api/v1/auditoria/filtros').flush({ usuarios: [], acciones: [], entidades: [], roles: [], temas: [] });
    auditoria.detectChanges();
    http.verify();
  });

  async function marco(ancho: number, alto: number, contenido: string): Promise<HTMLIFrameElement> {
    const estilos = Array.from(document.styleSheets).flatMap(hoja => {
      try { return Array.from(hoja.cssRules).filter(r => r.type !== CSSRule.IMPORT_RULE).map(r => r.cssText); }
      catch { return []; } // No copiar fuentes externas ni depender de su conexión.
    }).join('\n');
    const iframe = document.createElement('iframe');
    iframe.style.cssText = `position:absolute;left:-20000px;top:0;width:${ancho}px;height:${alto}px;border:0`;
    iframe.setAttribute('aria-hidden', 'true');
    const cargado = new Promise<void>(resolve => { iframe.onload = () => resolve(); });
    iframe.srcdoc = `<!doctype html><html><head><style>${estilos}</style></head><body>${contenido}</body></html>`;
    document.body.appendChild(iframe);
    await cargado;
    return iframe;
  }

  for (const ancho of [320, 375, 768, 1024, 1440]) {
    it(`mantiene cabecera, perfil, filtros y eventos dentro de ${ancho}px sin desbordar la página`, async () => {
      layout.componentInstance.esMovil = ancho < 1024;
      layout.componentInstance.sidebarVisible = ancho >= 1024;
      layout.detectChanges();
      const clon = layout.nativeElement.cloneNode(true) as HTMLElement;
      clon.querySelector('.main-content-custom')!.appendChild(auditoria.nativeElement.cloneNode(true));
      const iframe = await marco(ancho, 900, clon.outerHTML);
      try {
        const doc = iframe.contentDocument!;
        const vista = iframe.contentWindow!;
        expect(doc.documentElement.scrollWidth).withContext('La página no debe requerir scroll horizontal').toBeLessThanOrEqual(ancho + 1);
        const cabecera = doc.querySelector('.global-header')!.getBoundingClientRect();
        const perfil = doc.querySelector('.user-profile-btn')!.getBoundingClientRect();
        expect(perfil.right).toBeLessThanOrEqual(ancho);
        expect(perfil.bottom).toBeLessThanOrEqual(cabecera.bottom + 1);
        expect(doc.querySelector('.audit-page')!.getBoundingClientRect().top).toBeGreaterThanOrEqual(cabecera.bottom);
        for (const control of Array.from(doc.querySelectorAll('.filter-grid input, .filter-grid select'))) {
          const r = control.getBoundingClientRect();
          expect(r.left).toBeGreaterThanOrEqual(0);
          expect(r.right).toBeLessThanOrEqual(ancho + 1);
        }
        expect(vista.getComputedStyle(doc.querySelector('.event-cards')!).display === 'none').toBe(ancho > 650);
      } finally { iframe.remove(); }
    });
  }

  for (const [ancho, alto] of [[320, 640], [812, 375], [1440, 900]]) {
    it(`mantiene cierre y pie del detalle visibles con scroll propio en ${ancho}×${alto}`, async () => {
      auditoria.componentInstance.detalle = {
        id: 'sintetico', ocurridoEn: '2026-12-01T02:30:00Z', actorNombre: usuario.nombre,
        actorEmail: usuario.email, rol: 'ADMIN', accion: 'MODIFICACION', tipoEntidad: 'Solicitud',
        entidadId: 'sintetico', resultado: 'OK',
        cambios: Array.from({ length: 50 }, (_, n) => ({ ruta: `campo${n}`, campo: `Campo sintético ${n}`,
          tipo: 'modificacion', antesRegistrado: true, despuesRegistrado: true,
          antes: 'Dato anterior extenso para prueba', despues: 'Dato posterior extenso para prueba' })),
      } as never;
      auditoria.changeDetectorRef.markForCheck();
      auditoria.detectChanges();
      const clon = auditoria.nativeElement.cloneNode(true) as HTMLElement;
      clon.querySelector('.detail-modal')!.removeAttribute('open');
      auditoria.componentInstance.cerrarDetalle();
      auditoria.changeDetectorRef.markForCheck();
      auditoria.detectChanges();
      const iframe = await marco(ancho, alto, clon.outerHTML);
      try {
        const doc = iframe.contentDocument!;
        const dialogo = doc.querySelector('.detail-modal') as HTMLDialogElement;
        dialogo.showModal();
        expect(dialogo.matches(':modal')).toBeTrue();
        const rect = dialogo.getBoundingClientRect();
        expect(rect.left).toBeGreaterThanOrEqual(0);
        expect(rect.top).toBeGreaterThanOrEqual(0);
        expect(rect.right).toBeLessThanOrEqual(ancho + 1);
        expect(rect.bottom).toBeLessThanOrEqual(alto + 1);
        const cierre = doc.querySelector('.close-detail')!.getBoundingClientRect();
        const pie = dialogo.querySelector('footer')!.getBoundingClientRect();
        expect(cierre.bottom).toBeLessThanOrEqual(alto);
        expect(pie.bottom).toBeLessThanOrEqual(alto);
        const cuerpo = doc.querySelector('.detail-body') as HTMLElement;
        expect(cuerpo.scrollHeight).toBeGreaterThan(cuerpo.clientHeight);
        expect(cuerpo.clientHeight).toBeGreaterThan(0);
      } finally { iframe.remove(); }
    });
  }
});
