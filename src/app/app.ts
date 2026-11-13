import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { GlobalFeedbackComponent } from './shared/components/global-feedback/global-feedback.component';
import { ConfirmacionGlobalComponent } from './shared/components/confirmacion-global/confirmacion-global.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, GlobalFeedbackComponent, ConfirmacionGlobalComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit, OnDestroy {
  protected readonly title = signal('AssayLab');
  protected readonly pantallaLista = signal(false);

  // Captura antes del value accessor de Angular: los campos decimales aceptan
  // tanto coma como punto sin depender de la configuración regional del navegador.
  private readonly normalizarDecimal = (evento: Event): void => {
    const entrada = evento.target;
    if (!(entrada instanceof HTMLInputElement) || !entrada.hasAttribute('data-decimal')) return;
    if (!entrada.value.includes(',')) return;
    const inicio = entrada.selectionStart;
    const fin = entrada.selectionEnd;
    entrada.value = entrada.value.replaceAll(',', '.');
    if (inicio !== null && fin !== null) entrada.setSelectionRange(inicio, fin);
  };

  ngOnInit(): void { document.addEventListener('input', this.normalizarDecimal, true); }
  ngOnDestroy(): void { document.removeEventListener('input', this.normalizarDecimal, true); }
}
