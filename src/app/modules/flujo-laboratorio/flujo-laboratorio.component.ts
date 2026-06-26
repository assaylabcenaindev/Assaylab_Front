import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

type ScreenKey =
  | 'cotizacion'
  | 'versiones-cotizacion'
  | 'portal-cliente'
  | 'confirmacion-pago'
  | 'pago-orden'
  | 'flujo-tecnico'
  | 'ordenes-analista'
  | 'registro-resultados'
  | 'correcciones-tecnicas'
  | 'autorizacion-informe'
  | 'informe-final'
  | 'entrega-documental'
  | 'auditoria';

interface LabScreen {
  key: ScreenKey;
  eyebrow: string;
  title: string;
  description: string;
  status: string;
  summary: Array<{ label: string; value: string }>;
  primaryAction: string;
  secondaryAction: string;
}

interface AnalysisLine {
  name: string;
  method: string;
  price: number;
  selected: boolean;
}

interface WorkOrder {
  code: string;
  sample: string;
  analysis: string;
  priority: string;
  status: string;
}

interface ResultRow {
  parameter: string;
  value: string;
  unit: string;
  reference: string;
}

interface AuditEvent {
  time: string;
  user: string;
  action: string;
  object: string;
  result: string;
}

interface NotificationRow {
  channel: string;
  recipient: string;
  subject: string;
  status: string;
  evidence: string;
}

@Component({
  selector: 'app-flujo-laboratorio',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './flujo-laboratorio.component.html',
  styleUrls: ['./flujo-laboratorio.component.css']
})
export class FlujoLaboratorioComponent implements OnInit {
  private route = inject(ActivatedRoute);

  screen!: LabScreen;

  screens: Record<ScreenKey, LabScreen> = {
    'cotizacion': {
      key: 'cotizacion',
      eyebrow: 'Etapa comercial',
      title: 'Generación de cotización',
      description: 'Selecciona análisis, registra valores comerciales y conserva versiones de recotización asociadas a la solicitud.',
      status: 'Pendiente de envío',
      summary: [
        { label: 'Solicitud', value: 'SOL-2026-482901' },
        { label: 'Cliente', value: 'Industria Andina S.A.' },
        { label: 'Versión', value: 'V2' }
      ],
      primaryAction: 'Generar documento',
      secondaryAction: 'Guardar borrador'
    },
    'portal-cliente': {
      key: 'portal-cliente',
      eyebrow: 'Autoservicio',
      title: 'Portal del cliente',
      description: 'Permite revisar cotizaciones, aprobar, rechazar, solicitar recotización y consultar estados e informes emitidos.',
      status: 'Cotización enviada',
      summary: [
        { label: 'Cotización activa', value: 'COT-2026-0187' },
        { label: 'Estado', value: 'En revisión del cliente' },
        { label: 'Informe', value: 'No emitido' }
      ],
      primaryAction: 'Aprobar cotización',
      secondaryAction: 'Solicitar recotización'
    },
    'versiones-cotizacion': {
      key: 'versiones-cotizacion',
      eyebrow: 'Control comercial',
      title: 'Versiones de cotizacion y estado comercial',
      description: 'Mantiene la cotizacion vigente, versiones anteriores, motivos de recotizacion y evidencia de respuesta del cliente.',
      status: 'V2 vigente',
      summary: [
        { label: 'Solicitud', value: 'SOL-2026-482901' },
        { label: 'Versiones', value: '3 registradas' },
        { label: 'Decision cliente', value: 'Cambios solicitados' }
      ],
      primaryAction: 'Crear nueva version',
      secondaryAction: 'Ver evidencia'
    },
    'confirmacion-pago': {
      key: 'confirmacion-pago',
      eyebrow: 'Validacion administrativa',
      title: 'Confirmacion administrativa del pago',
      description: 'Documenta la validacion interna del pago aprobado antes de permitir la generacion de la orden de trabajo.',
      status: 'Comprobante recibido',
      summary: [
        { label: 'Cotizacion', value: 'COT-2026-0187 V2' },
        { label: 'Monto aprobado', value: '$ 286.00' },
        { label: 'Validacion', value: 'Pendiente' }
      ],
      primaryAction: 'Validar pago',
      secondaryAction: 'Marcar observado'
    },
    'pago-orden': {
      key: 'pago-orden',
      eyebrow: 'Administración',
      title: 'Confirmación de pago y orden de trabajo',
      description: 'Registra la validación administrativa del pago y habilita la generación de la orden de trabajo.',
      status: 'Pago por validar',
      summary: [
        { label: 'Factura', value: 'FAC-00981' },
        { label: 'Monto', value: '$ 286.00' },
        { label: 'Orden', value: 'Por generar' }
      ],
      primaryAction: 'Confirmar pago',
      secondaryAction: 'Guardar validación'
    },
    'flujo-tecnico': {
      key: 'flujo-tecnico',
      eyebrow: 'Control de habilitacion',
      title: 'Habilitacion del flujo tecnico',
      description: 'Verifica solicitud, cotizacion aprobada y pago confirmado antes de publicar la orden en la bandeja tecnica.',
      status: 'Listo para habilitar',
      summary: [
        { label: 'Solicitud valida', value: 'Si' },
        { label: 'Cotizacion aprobada', value: 'Si' },
        { label: 'Pago confirmado', value: 'Si' }
      ],
      primaryAction: 'Habilitar bandeja tecnica',
      secondaryAction: 'Revisar requisitos'
    },
    'ordenes-analista': {
      key: 'ordenes-analista',
      eyebrow: 'Trabajo técnico',
      title: 'Bandeja de órdenes del analista',
      description: 'Organiza órdenes disponibles o asignadas para revisar datos del análisis y tomar una orden.',
      status: 'Órdenes disponibles',
      summary: [
        { label: 'Disponibles', value: '7' },
        { label: 'Asignadas', value: '3' },
        { label: 'Urgentes', value: '2' }
      ],
      primaryAction: 'Tomar orden',
      secondaryAction: 'Ver detalle'
    },
    'registro-resultados': {
      key: 'registro-resultados',
      eyebrow: 'Resultados',
      title: 'Registro de resultados',
      description: 'Ingresa valores del análisis, aplica parámetros, guarda avances y conserva trazabilidad de correcciones.',
      status: 'En análisis',
      summary: [
        { label: 'Orden', value: 'OT-2026-144' },
        { label: 'Analista', value: 'Dra. Molina' },
        { label: 'Avance', value: '65%' }
      ],
      primaryAction: 'Guardar resultados',
      secondaryAction: 'Registrar corrección'
    },
    'correcciones-tecnicas': {
      key: 'correcciones-tecnicas',
      eyebrow: 'Cierre tecnico',
      title: 'Correcciones y cierre tecnico del analisis',
      description: 'Registra observaciones, historial de ajustes y bloqueo de envio a informe mientras existan resultados pendientes.',
      status: 'Correccion en revision',
      summary: [
        { label: 'Orden', value: 'OT-2026-144' },
        { label: 'Pendientes', value: '1 analisis' },
        { label: 'Historial', value: '2 cambios' }
      ],
      primaryAction: 'Cerrar analisis',
      secondaryAction: 'Guardar correccion'
    },
    'autorizacion-informe': {
      key: 'autorizacion-informe',
      eyebrow: 'Revisión técnica',
      title: 'Vista previa y autorización del informe',
      description: 'Revisa resultados, observaciones y estructura del informe antes de autorizar o solicitar correcciones.',
      status: 'Pendiente de autorización',
      summary: [
        { label: 'Informe', value: 'INF-2026-144' },
        { label: 'Revisor', value: 'Responsable técnico' },
        { label: 'Correcciones', value: '1 pendiente' }
      ],
      primaryAction: 'Autorizar informe',
      secondaryAction: 'Solicitar corrección'
    },
    'informe-final': {
      key: 'informe-final',
      eyebrow: 'Cierre',
      title: 'Informe final y auditoría',
      description: 'Consulta el informe emitido con firma autorizada, código QR y trazabilidad completa del proceso.',
      status: 'Emitido',
      summary: [
        { label: 'Informe final', value: 'INF-2026-144' },
        { label: 'Firma', value: 'Autorizada' },
        { label: 'QR', value: 'Activo' }
      ],
      primaryAction: 'Descargar informe',
      secondaryAction: 'Ver auditoría'
    },
    'entrega-documental': {
      key: 'entrega-documental',
      eyebrow: 'Entrega al cliente',
      title: 'Entrega y consulta documental',
      description: 'Registra envio, disponibilidad del informe final, consulta del cliente y reintentos cuando una notificacion falla.',
      status: 'Informe disponible',
      summary: [
        { label: 'Informe', value: 'INF-2026-144' },
        { label: 'Entrega', value: 'Correo enviado' },
        { label: 'Consulta', value: 'Pendiente cliente' }
      ],
      primaryAction: 'Reenviar informe',
      secondaryAction: 'Copiar enlace'
    },
    'auditoria': {
      key: 'auditoria',
      eyebrow: 'Trazabilidad',
      title: 'Auditoria e historial de acciones criticas',
      description: 'Permite consultar usuario, fecha, accion, elemento afectado, resultado y evidencia asociada a cambios relevantes.',
      status: 'Monitoreo activo',
      summary: [
        { label: 'Eventos hoy', value: '42' },
        { label: 'Alertas', value: '2' },
        { label: 'Notificaciones', value: '18' }
      ],
      primaryAction: 'Exportar auditoria',
      secondaryAction: 'Filtrar eventos'
    }
  };

  analyses: AnalysisLine[] = [
    { name: 'Recuento de aerobios mesófilos', method: 'AOAC 990.12', price: 42, selected: true },
    { name: 'Coliformes totales', method: 'NTE INEN 1529-7', price: 38, selected: true },
    { name: 'pH y conductividad', method: 'SM 4500-H+', price: 24, selected: false },
    { name: 'Metales pesados', method: 'ICP-MS interno', price: 96, selected: true }
  ];

  versions = [
    { version: 'V1', date: '2026-06-02', status: 'Rechazada', amount: '$ 248.00' },
    { version: 'V2', date: '2026-06-05', status: 'Vigente', amount: '$ 286.00' },
    { version: 'V3', date: '2026-06-08', status: 'Borrador', amount: '$ 301.00' }
  ];

  workOrders: WorkOrder[] = [
    { code: 'OT-2026-144', sample: 'Agua de proceso', analysis: 'Microbiológico', priority: 'Urgente', status: 'Disponible' },
    { code: 'OT-2026-145', sample: 'Harina lote A12', analysis: 'Bromatológico', priority: 'Normal', status: 'Asignada' },
    { code: 'OT-2026-146', sample: 'Suelo agrícola', analysis: 'Químico', priority: 'Normal', status: 'Disponible' }
  ];

  results: ResultRow[] = [
    { parameter: 'Aerobios mesófilos', value: '120', unit: 'UFC/g', reference: '< 500' },
    { parameter: 'Coliformes totales', value: 'Ausencia', unit: 'NMP/g', reference: 'Ausencia' },
    { parameter: 'pH', value: '6.8', unit: 'pH', reference: '6.5 - 7.5' }
  ];

  requirements = [
    { name: 'Solicitud registrada y completa', owner: 'Administracion', status: 'Cumple' },
    { name: 'Cotizacion vigente aprobada por cliente', owner: 'Cliente', status: 'Cumple' },
    { name: 'Pago confirmado por laboratorio', owner: 'Administracion', status: 'Cumple' },
    { name: 'Analisis configurados con metodo vigente', owner: 'Responsable tecnico', status: 'Revisar' }
  ];

  corrections = [
    { date: '2026-06-10 09:20', field: 'pH', previous: '7.9', current: '6.8', reason: 'Correccion por recalibracion' },
    { date: '2026-06-10 11:45', field: 'Observacion', previous: 'Sin nota', current: 'Muestra refrigerada', reason: 'Dato omitido en avance' }
  ];

  auditEvents: AuditEvent[] = [
    { time: '08:30', user: 'Admin. Rivera', action: 'Creo solicitud', object: 'SOL-2026-482901', result: 'Exitoso' },
    { time: '10:15', user: 'Cliente portal', action: 'Solicito recotizacion', object: 'COT-2026-0187 V1', result: 'Registrado' },
    { time: '12:05', user: 'Admin. Rivera', action: 'Confirmo pago', object: 'FAC-00981', result: 'Validado' },
    { time: '15:40', user: 'Dra. Molina', action: 'Corrigio resultado', object: 'OT-2026-144', result: 'Pendiente revision' },
    { time: '17:05', user: 'Resp. tecnico', action: 'Autorizo informe', object: 'INF-2026-144', result: 'Emitido' }
  ];

  notifications: NotificationRow[] = [
    { channel: 'Correo', recipient: 'calidad@andina.com', subject: 'Cotizacion COT-2026-0187', status: 'Entregado', evidence: 'MSG-9821' },
    { channel: 'Portal', recipient: 'Industria Andina S.A.', subject: 'Informe final disponible', status: 'Publicado', evidence: 'VIEW-144' },
    { channel: 'Correo', recipient: 'pagos@andina.com', subject: 'Confirmacion de pago', status: 'Error', evidence: 'SMTP-421' }
  ];

  ngOnInit(): void {
    this.route.data.subscribe(data => {
      const key = (data['screen'] || 'cotizacion') as ScreenKey;
      this.screen = this.screens[key];
    });
  }

  get quoteTotal(): number {
    return this.analyses
      .filter(analysis => analysis.selected)
      .reduce((total, analysis) => total + analysis.price, 0);
  }
}
