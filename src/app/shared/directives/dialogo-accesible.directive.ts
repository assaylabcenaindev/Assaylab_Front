import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Directive, ElementRef, EventEmitter, HostListener, Injectable, OnDestroy, Output, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class BloqueoDesplazamientoDialogos {
  private readonly documento = inject(DOCUMENT);
  private abiertos = 0;
  private anterior = '';

  adquirir(): () => void {
    if (this.abiertos++ === 0) {
      this.anterior = this.documento.body.style.overflow;
      this.documento.body.style.overflow = 'hidden';
    }
    let liberado = false;
    return () => {
      if (liberado) return;
      liberado = true;
      if (--this.abiertos === 0) this.documento.body.style.overflow = this.anterior;
    };
  }
}

/** La capa nativa evita que cabeceras, transformaciones o recortes atrapen el diálogo. */
@Directive({ selector: 'dialog[appDialogoAccesible]', standalone: true })
export class DialogoAccesibleDirective implements AfterViewInit, OnDestroy {
  private readonly elemento = inject<ElementRef<HTMLDialogElement>>(ElementRef);
  private readonly documento = inject(DOCUMENT);
  private readonly bloqueo = inject(BloqueoDesplazamientoDialogos);
  private restaurarScroll?: () => void;
  private origen: HTMLElement | null = null;
  private destruido = false;
  @Output() dialogoCerrar = new EventEmitter<void>();

  ngAfterViewInit(): void {
    this.origen = this.documento.activeElement as HTMLElement | null;
    this.elemento.nativeElement.showModal();
    this.restaurarScroll = this.bloqueo.adquirir();
  }

  @HostListener('cancel', ['$event'])
  cancelar(evento: Event): void {
    evento.preventDefault();
    this.dialogoCerrar.emit();
  }

  @HostListener('close')
  cerrado(): void {
    if (!this.destruido) this.dialogoCerrar.emit();
  }

  @HostListener('click', ['$event'])
  fondo(evento: MouseEvent): void {
    const dialogo = this.elemento.nativeElement;
    if (evento.target !== dialogo) return;
    const r = dialogo.getBoundingClientRect();
    if (evento.clientX < r.left || evento.clientX > r.right || evento.clientY < r.top || evento.clientY > r.bottom)
      this.dialogoCerrar.emit();
  }

  ngOnDestroy(): void {
    this.destruido = true;
    if (this.elemento.nativeElement.open) this.elemento.nativeElement.close();
    this.restaurarScroll?.();
    if (this.origen?.isConnected) this.origen.focus({ preventScroll: true });
  }
}
