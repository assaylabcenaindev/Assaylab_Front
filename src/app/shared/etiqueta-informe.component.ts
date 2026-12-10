import { CommonModule, DOCUMENT } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, HostListener, Input, OnDestroy, ViewChild, inject } from '@angular/core';

type RectanguloAyuda = { left: number; right: number; top: number; bottom: number };
export function posicionarAyuda(ancla: RectanguloAyuda, ancho: number, alto: number, limites: RectanguloAyuda) {
  const left = Math.max(limites.left, Math.min(ancla.left, limites.right - ancho));
  const debajo = ancla.bottom + 8;
  const top = debajo + alto <= limites.bottom ? debajo
    : Math.max(limites.top, Math.min(ancla.top - alto - 8, limites.bottom - alto));
  return { left, top: Math.max(limites.top, Math.min(top, limites.bottom - alto)) };
}

export const CAMPOS_INFORME: Record<string, { nombre: string; ayuda: string }> = {
  fechaEmision: { nombre: 'FECHA DE EMISIÓN DEL INFORME', ayuda: 'Se asigna al emitir el documento. No es la fecha de recepción, recolección ni finalización del ensayo.' },
  cliente: { nombre: 'CLIENTE', ayuda: 'Persona o razón social a cuyo nombre se emite el informe. No es necesariamente quien entrega la muestra.' },
  direccionCliente: { nombre: 'DIRECCIÓN DEL CLIENTE', ayuda: 'Dirección que se imprimirá bajo CLIENTE en el informe.' },
  matriz: { nombre: 'MUESTRA', ayuda: 'Tipo o familia del producto (matriz). Ejemplo: Azúcar y derivados. No es el nombre comercial.' },
  muestra: { nombre: 'MUESTRA', ayuda: 'Tipo o familia del producto. Ejemplo: Azúcar y derivados.' },
  descripcion: { nombre: 'DESCRIPCIÓN', ayuda: 'Identificación concreta del producto, con su marca si corresponde. Ejemplo: Panela molida CANAPÈ.' },
  marca: { nombre: 'Marca (dato adicional)', ayuda: 'Dato de identificación interna. Para imprimirla, inclúyela también en DESCRIPCIÓN.' },
  lote: { nombre: 'Lote / Identificación', ayuda: 'Código declarado del lote. Conserva letras y ceros iniciales, por ejemplo 020612. Puede no constar.' },
  fechaElaboracion: { nombre: 'FECHA DE ELABORACIÓN', ayuda: 'Fecha de fabricación declarada por el cliente o la etiqueta. Si no consta, déjala vacía; no inventes el día.' },
  fechaVencimiento: { nombre: 'FECHA DE VENCIMIENTO', ayuda: 'Fecha de caducidad declarada o rotulada. Puede no constar. En el informe se puede conservar una fecha solo mensual.' },
  fechaHoraToma: { nombre: 'FECHA/HORA DE TOMA DE MUESTRA', ayuda: 'Momento de recolección, no de recepción. Si no consta, déjalo vacío.' },
  fechaHoraTomaMuestra: { nombre: 'FECHA/HORA DE TOMA DE MUESTRA', ayuda: 'Momento en que se recolectó. Puede decir No consta; no es la fecha de recepción.' },
  lugarToma: { nombre: 'LUGAR DE TOMA DE MUESTRA', ayuda: 'Sitio donde se recolectó la muestra. Puede no constar.' },
  lugarTomaMuestra: { nombre: 'LUGAR DE TOMA DE MUESTRA', ayuda: 'Sitio donde se recolectó la muestra. Puede no constar.' },
  responsableToma: { nombre: 'RESPONSABLE', ayuda: 'Nombre del responsable de la toma, si se conoce. No es el firmante ni el analista del informe. Puede no aplicar.' },
  muestraTomadaPor: { nombre: 'MUESTRA TOMADA POR', ayuda: 'Persona o entidad que realizó la recolección, por ejemplo Cliente. No indica quién recibió ni quién analizó.' },
  fechaRecepcion: { nombre: 'FECHA DE RECEPCIÓN', ayuda: 'Día real en que el laboratorio recibió la muestra; no es la fecha de solicitud.' },
  periodoEnsayo: { nombre: 'PERÍODO DE REALIZACIÓN DE ENSAYO', ayuda: 'Fechas reales de inicio y finalización de las pruebas, por ejemplo 09-02-2026 — 04-03-2026.' },
  periodoEnsayoInicio: { nombre: 'PERÍODO DE REALIZACIÓN DE ENSAYO — inicio', ayuda: 'Primera fecha real de ejecución. Junto con el fin forma el período impreso en el informe.' },
  periodoEnsayoFin: { nombre: 'PERÍODO DE REALIZACIÓN DE ENSAYO — fin', ayuda: 'Fecha real en que finalizaron los ensayos. No puede ser anterior al inicio.' },
  temperaturaRecepcion: { nombre: 'TEMPERATURA', ayuda: 'Temperatura o condición térmica observada al recibir: Ambiente, Refrigeración o valor medido. No se deduce de la conservación prevista.' },
  contenidoDeclarado: { nombre: 'CONTENIDO DECLARADO', ayuda: 'Cantidad indicada por el cliente o el rotulado. Ejemplo: 4 unidades de 100 g c/u. Puede no constar; no se copia de la cantidad prevista.' },
  contenidoEncontrado: { nombre: 'CONTENIDO ENCONTRADO', ayuda: 'Cantidad verificada físicamente al recibir la muestra. No es la presentación comercial del anexo nutricional.' },
  tipoEnvase: { nombre: 'TIPO DE ENVASE', ayuda: 'Recipiente físico de la muestra recibida, por ejemplo Funda plástica o Frasco estéril.' },
  cantidad: { nombre: 'Cantidad prevista para enviar (planificación)', ayuda: 'Estimación para preparar el análisis. No es un campo del informe y no sustituye CONTENIDO DECLARADO o ENCONTRADO.' },
  conservacion: { nombre: 'Conservación prevista (planificación)', ayuda: 'Cómo se debe transportar o mantener la muestra. No sustituye la TEMPERATURA observada al recibir.' },
  parametroOrganoleptico: { nombre: 'PARÁMETROS', ayuda: 'Característica observada: color, olor, estado, sabor u otra que corresponda. No todas aplican a todas las muestras.' },
  resultadoOrganoleptico: { nombre: 'RESULTADO', ayuda: 'Observación sensorial para el parámetro de esta fila, por ejemplo Característico o Sólido. No es un resultado de ensayo analítico.' },
};

@Component({
  selector: 'app-etiqueta-informe',
  standalone: true,
  imports: [CommonModule],
  template: `{{ dato.nombre }} <span class="ayuda"
    (mouseenter)="mostrar()" (mouseleave)="ocultar()" (focusin)="mostrar()" (focusout)="ocultar()">
    <span #trigger class="trigger" tabindex="0" role="img" [attr.aria-label]="'Ayuda: ' + dato.ayuda">?</span>
    <span #cuadro *ngIf="abierta" class="explicacion" aria-hidden="true"
      [style.left.px]="left" [style.top.px]="top" [style.width.px]="ancho"
      [style.max-height.px]="altoMaximo">{{ dato.ayuda }}</span>
  </span>`,
  styles: [`
    :host { display: inline; min-width: 0; overflow-wrap: anywhere; }
    .ayuda { position: relative; display: inline-block; font-weight: normal; }
    .trigger { display: inline-flex; align-items: center; justify-content: center;
      border: 1px solid #86b77d; border-radius: 50%; background: #fff; color: #246f24;
      width: 16px; height: 16px; font-size: 11px; line-height: 1; font-weight: 700; cursor: help; vertical-align: middle; }
    .trigger:focus-visible { outline: 2px solid #44ad33; outline-offset: 3px; }
    .explicacion { position: fixed; z-index: 1200; box-sizing: border-box; overflow: auto;
      padding: 10px; border-radius: 8px; background: #193c24; overflow-wrap: anywhere;
      color: #fff; font-size: 13px; line-height: 1.5; box-shadow: 0 4px 12px #0003; }
  `],
})
export class EtiquetaInformeComponent implements OnDestroy {
  private readonly documento = inject(DOCUMENT);
  private readonly cdr = inject(ChangeDetectorRef);
  @ViewChild('trigger') trigger?: ElementRef<HTMLElement>;
  @ViewChild('cuadro') cuadro?: ElementRef<HTMLElement>;
  abierta = false;
  left = 0;
  top = 0;
  ancho = 280;
  altoMaximo = 300;
  private readonly cerrarPorScroll = () => { this.ocultar(); this.cdr.markForCheck(); };
  @Input({ required: true }) campo = '';
  get dato(): { nombre: string; ayuda: string } {
    return CAMPOS_INFORME[this.campo] ?? { nombre: this.campo, ayuda: 'Dato complementario del informe.' };
  }

  mostrar(): void {
    const trigger = this.trigger?.nativeElement;
    const ventana = this.documento.defaultView;
    if (!trigger || !ventana || this.abierta) return;
    const contenedor = trigger.closest('.main-content-custom')?.getBoundingClientRect();
    const limites = {
      left: Math.max(8, (contenedor?.left ?? 0) + 8),
      right: Math.min(ventana.innerWidth - 8, (contenedor?.right ?? ventana.innerWidth) - 8),
      top: Math.max(8, (contenedor?.top ?? 0) + 8),
      bottom: Math.min(ventana.innerHeight - 8, (contenedor?.bottom ?? ventana.innerHeight) - 8),
    };
    this.ancho = Math.max(1, Math.min(320, limites.right - limites.left));
    this.altoMaximo = Math.max(1, limites.bottom - limites.top);
    this.abierta = true;
    this.cdr.detectChanges();
    const cuadro = this.cuadro!.nativeElement.getBoundingClientRect();
    Object.assign(this, posicionarAyuda(trigger.getBoundingClientRect(), this.ancho, cuadro.height, limites));
    this.documento.addEventListener('scroll', this.cerrarPorScroll, true);
    this.cdr.markForCheck();
  }

  @HostListener('window:resize')
  @HostListener('document:keydown.escape')
  ocultar(): void {
    this.abierta = false;
    this.documento.removeEventListener('scroll', this.cerrarPorScroll, true);
  }
  ngOnDestroy(): void { this.ocultar(); }
}
