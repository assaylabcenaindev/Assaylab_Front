import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-modulo-no-disponible',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="pending-page">
      <section>
        <i class="pi pi-clock" aria-hidden="true"></i>
        <h1>Función aún no disponible</h1>
        <p>Este proceso se habilitará cuando esté completo y validado.</p>
        <a routerLink="/dashboard">Volver al inicio</a>
      </section>
    </main>
  `,
  styles: [`
    .pending-page { min-height: calc(100vh - 72px); display: grid; place-items: center; padding: 2rem; background: #f6fbf5; }
    section { max-width: 32rem; padding: 2.5rem; text-align: center; background: #fff; border: 1px solid #b9dfb3; border-radius: 12px; }
    i { font-size: 2rem; color: #246f24; }
    h1 { margin: 1rem 0 .5rem; color: #246f24; }
    p { color: #66734a; }
    a { display: inline-block; margin-top: 1rem; color: #44ad33; font-weight: 700; }
  `],
})
export class ModuloNoDisponibleComponent {}
