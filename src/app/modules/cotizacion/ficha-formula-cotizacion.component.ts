import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormulaCotizacion } from '../../core/services/cotizaciones.service';

export function etiquetaTipoFormula(formula: FormulaCotizacion): string {
  switch (formula.tipoConfiguracion) {
    case 'resultadoDirecto': return 'Resultado directo';
    case 'formula': return 'Fórmula calculada';
    case 'valorConstante': return 'Valor constante (legado)';
    default: return 'Tipo no disponible';
  }
}

@Component({
  selector: 'app-ficha-formula-cotizacion',
  standalone: true,
  imports: [CommonModule],
  template: `
    <article class="ficha" [class.elegida]="seleccionada">
      <header><strong>{{formula.nombre || 'Sin nombre'}} · V{{formula.numeroVersion}}</strong>
        <span class="tipo">{{tipo}}</span></header>
      <p *ngIf="formula.activa === false" class="aviso">Versión histórica conservada; no está disponible para nuevas selecciones.</p>
      <p *ngIf="!formula.metodoNorma" class="aviso">Falta método documentado. No se puede elegir para emitir.</p>
      <dl>
        <div class="metodo"><dt>Método</dt><dd>{{formula.metodoNorma || 'Sin documentar'}}</dd></div>
        <div><dt>Límite de cuantificación</dt><dd>{{formula.limiteCuantificacion || 'N/A'}}</dd></div>
        <div><dt>Unidad del resultado</dt><dd>{{formula.unidadResultado || 'Sin unidad'}}</dd></div>
      </dl>
      <div class="expresion"><span>Expresión final</span>
        <p *ngIf="formula.tipoConfiguracion === 'resultadoDirecto'">{{formula.soloCotizacion ? 'No aplica: servicio comercial, sin captura ni cálculo de laboratorio.' : 'No aplica: el analista registra directamente el resultado, sin cálculo.'}}</p>
        <code *ngIf="formula.tipoConfiguracion !== 'resultadoDirecto'">{{formula.expresion || 'Expresión no disponible'}}</code>
      </div>
      <p *ngIf="formula.soloCotizacion" class="comercial">Solo cotización · No genera OT ni informe de resultados.</p>
      <ng-content></ng-content>
    </article>`,
  styles: [`
    :host{display:block;min-width:0}.ficha{padding:.9rem 1rem;border:1px solid #dce6d8;border-radius:.65rem;background:#fafcf9;color:#26324a;min-width:0}
    .ficha.elegida{border-color:#b9dfb3;background:#f2f8ef}header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.5rem}
    header strong{font-size:.9rem;overflow-wrap:anywhere}.tipo{font-size:.75rem;padding:.25rem .5rem;border-radius:1rem;background:#e5efdf;color:#246f24;font-weight:700}
    dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem;margin:.8rem 0}.metodo{grid-column:1/-1}
    dt,.expresion>span{font-size:.75rem;color:#617084;font-weight:600}dd{margin:.2rem 0 0;font-size:.85rem;white-space:pre-wrap;overflow-wrap:anywhere}
    .expresion{border-top:1px solid #dce6d8;padding-top:.65rem;min-width:0}.expresion code{display:block;padding:.65rem;margin-top:.35rem;background:#fff;border:1px solid #e2e9df;border-radius:.4rem;font-size:.8rem;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6}
    .expresion p,.aviso,.comercial{margin:.35rem 0 0;font-size:.8rem;line-height:1.5}.aviso{color:#9c5b13}.comercial{color:#246f24;font-weight:600}
    @media(max-width:450px){dl{grid-template-columns:1fr}}
  `],
})
export class FichaFormulaCotizacionComponent {
  @Input({ required: true }) formula!: FormulaCotizacion;
  @Input() seleccionada = false;
  get tipo(): string { return etiquetaTipoFormula(this.formula); }
}
