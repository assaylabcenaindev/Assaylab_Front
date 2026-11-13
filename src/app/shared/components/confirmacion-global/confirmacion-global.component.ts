import { CommonModule } from '@angular/common';
import { Component, HostListener, inject } from '@angular/core';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';

@Component({
  selector: 'app-confirmacion-global',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './confirmacion-global.component.html',
  styleUrl: './confirmacion-global.component.css',
})
export class ConfirmacionGlobalComponent {
  readonly confirmacion = inject(ConfirmacionService);

  @HostListener('document:keydown.escape')
  cancelarConEscape(): void {
    if (this.confirmacion.actual()) this.confirmacion.resolver(false);
  }
}
