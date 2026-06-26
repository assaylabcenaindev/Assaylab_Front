import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-solicitud',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './solicitud.component.html',
  styleUrls: ['./solicitud.component.css']
})
export class SolicitudComponent {
  readonly codigoMuestra = `SOL-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  readonly numeroSolicitud = `ORD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  solicitud = {
    cliente: {
      nombre: '',
      identificacion: '',
      responsable: '',
      telefono: '',
      correo: '',
      direccion: '',
      ciudadProvincia: '',
      empresa: ''
    },
    muestra: {
      codigoInterno: this.codigoMuestra,
      nombre: '',
      tipo: '',
      descripcion: '',
      cantidad: '',
      unidad: '',
      estado: '',
      condicionRecepcion: '',
      envase: ''
    },
    toma: {
      lugar: '',
      direccion: '',
      fecha: '',
      hora: '',
      persona: '',
      metodo: '',
      gps: ''
    },
    analisis: {
      tipo: '',
      ensayo: '',
      norma: '',
      prioridad: 'Normal',
      fechaRequerida: '',
      tiempoEstimado: ''
    },
    observaciones: {
      cliente: '',
      recepcion: '',
      estadoVisual: '',
      peso: '',
      dimension: '',
      temperatura: '',
      adicionales: ''
    },
    administrativo: {
      fechaIngreso: '',
      horaIngreso: '',
      responsableRecibe: '',
      numeroOrden: this.numeroSolicitud,
      estadoProceso: 'Ingresada',
      costo: '',
      formaPago: '',
      fechaEntrega: ''
    },
    cierre: {
      fechaAnalisis: '',
      analista: '',
      resultado: '',
      conclusiones: '',
      firma: '',
      fechaEmision: ''
    }
  };

  onSubmit(): void {
    console.log('Solicitud registrada:', this.solicitud);
  }
}
