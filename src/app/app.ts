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
    if (!(entrada instanceof HTMLInputElement) || !(entrada.hasAttribute('data-decimal') || entrada.inputMode === 'decimal')) return;
    if (entrada.closest('p-inputnumber')) return;
    if (!entrada.value.includes(',')) return;
    const inicio = entrada.selectionStart;
    const fin = entrada.selectionEnd;
    entrada.value = entrada.value.replaceAll('.', '').replace(',', '.');
    if (inicio !== null && fin !== null) entrada.setSelectionRange(inicio, fin);
  };

  private readonly mostrarDecimal = (evento: Event): void => {
    const entrada = evento.target;
    if (!(entrada instanceof HTMLInputElement) || entrada.type === 'number'
      || !(entrada.hasAttribute('data-decimal') || entrada.inputMode === 'decimal')) return;
    if (entrada.closest('p-inputnumber')) return;
    const valor = entrada.value.trim();
    if (!/^-?\d+(?:\.\d+)?$/.test(valor)) return;
    const [entero, decimal] = valor.split('.');
    entrada.value = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (decimal === undefined ? '' : ',' + decimal);
  };

  private readonly prepararDecimal = (evento: Event): void => {
    const entrada = evento.target;
    if (!(entrada instanceof HTMLInputElement) || !(entrada.hasAttribute('data-decimal') || entrada.inputMode === 'decimal')) return;
    if (entrada.closest('p-inputnumber')) return;
    if (entrada.value.includes(',')) entrada.value = entrada.value.replaceAll('.', '').replace(',', '.');
    else if (/^-?\d{1,3}(?:\.\d{3})+$/.test(entrada.value)) entrada.value = entrada.value.replaceAll('.', '');
  };

  ngOnInit(): void {
    document.addEventListener('input', this.normalizarDecimal, true);
    document.addEventListener('focusout', this.mostrarDecimal, true);
    document.addEventListener('focusin', this.prepararDecimal, true);
  }
  ngOnDestroy(): void {
    document.removeEventListener('input', this.normalizarDecimal, true);
    document.removeEventListener('focusout', this.mostrarDecimal, true);
    document.removeEventListener('focusin', this.prepararDecimal, true);
  }
}
