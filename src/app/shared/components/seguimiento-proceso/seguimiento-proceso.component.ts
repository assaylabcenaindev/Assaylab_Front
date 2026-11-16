import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { PortalSeguimiento } from '../../../core/models/portal.model';

@Component({
  selector: 'app-seguimiento-proceso', standalone: true, imports: [CommonModule],
  templateUrl: './seguimiento-proceso.component.html', styleUrl: './seguimiento-proceso.component.css',
})
export class SeguimientoProcesoComponent {
  @Input({ required: true }) seguimiento!: PortalSeguimiento;
  @Input() compacto = false;
  etiqueta(estado: string): string {
    return ({ PorEmpezar: 'Por empezar', EnPreparacion: 'En preparación', EnEjecucion: 'En ejecución', Completado: 'Análisis completados' } as Record<string, string>)[estado] ?? estado;
  }
}
