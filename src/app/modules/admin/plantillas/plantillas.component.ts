import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { PlantillaDocumento, PlantillasService, TipoPlantilla } from '../../../core/services/plantillas.service';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';
import { CredencialesInformeComponent } from './credenciales-informe.component';

type SeccionPlantilla = 'textos' | 'logo' | 'credenciales';
interface CampoPlantilla { clave: string; etiqueta: string; ayuda: string; maximo: number; filas: number; }

@Component({
  selector: 'app-plantillas',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, CredencialesInformeComponent],
  templateUrl: './plantillas.component.html',
  styleUrl: './plantillas.component.css',
})
export class PlantillasComponent implements OnInit {
  private readonly api = inject(PlantillasService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy = inject(DestroyRef);
  private readonly confirmacion = inject(ConfirmacionService);
  readonly auth = inject(AuthService);
  tipo: TipoPlantilla = 'solicitud';
  pestana: SeccionPlantilla = 'textos';
  plantillas: PlantillaDocumento[] = [];
  config: Record<string, string> = {};
  cargando = false;
  guardando = false;
  error = '';
  aviso = '';
  private original = '';
  private configuracionValida = false;
  readonly credenciales = ['firmaBase64', 'selloBase64'] as const;
  private readonly cotizacion: CampoPlantilla[] = [
    { clave: 'lema', etiqueta: 'Lema institucional', ayuda: 'Texto bajo la cabecera: «Somos soporte externo de aseguramiento de la calidad empresarial desde 1996».', maximo: 1000, filas: 3 },
    { clave: 'piePagina', etiqueta: 'Pie de página', ayuda: 'Dirección y contacto de la empresa. Se repite al final de cada página del documento.', maximo: 1500, filas: 3 },
    { clave: 'terminosCondiciones', etiqueta: 'Términos y condiciones', ayuda: 'Condiciones institucionales incluidas en las futuras cotizaciones.', maximo: 20000, filas: 9 },
    { clave: 'datosPago', etiqueta: 'Datos de pago', ayuda: 'Medios de pago, cuenta y datos para confirmar el pago.', maximo: 20000, filas: 6 },
    { clave: 'procesoQuejas', etiqueta: 'Proceso de tratamiento de quejas por actividades relativas al proceso de ensayos analíticos', ayuda: 'Procedimiento institucional de atención de quejas y reclamaciones.', maximo: 20000, filas: 9 },
  ];
  private readonly informe: CampoPlantilla[] = [
    { clave: 'descripcionLaboratorio', etiqueta: 'Descripción del servicio', ayuda: 'Texto de cabecera: «Análisis Físico - Químico… Servicios Profesionales».', maximo: 20000, filas: 3 },
    { clave: 'contactoPie', etiqueta: 'Pie de página', ayuda: 'Dirección y contacto de la empresa. Se repite en el informe y sus anexos.', maximo: 1500, filas: 3 },
  ];

  get nombre(): string { return this.tipo === 'solicitud' ? 'Solicitud de análisis' : this.tipo === 'cotizacion' ? 'Oferta de servicios' : 'Informe de resultados'; }
  get versiones(): PlantillaDocumento[] { return this.plantillas.filter(p => p.tipo === this.tipo); }
  get activa(): PlantillaDocumento | undefined { return this.versiones.find(p => p.activa); }
  get campos(): CampoPlantilla[] { return this.tipo === 'solicitud' ? this.cotizacion.slice(0,2) : this.tipo === 'cotizacion' ? this.cotizacion : this.informe; }
  get modificado(): boolean { return this.original !== JSON.stringify(this.config); }
  get puedeGuardar(): boolean { return this.configuracionValida && !this.cargando && !this.guardando && this.modificado && !this.imagenObligatoriaEliminada; }
  get imagenObligatoriaEliminada(): boolean {
    const anterior: Record<string,string> = JSON.parse(this.original || '{}');
    const campos = this.tipo === 'informeResultados' ? ['logoBase64'] : ['logoBase64', ...this.credenciales];
    return campos.some(campo => !!anterior[campo]?.trim() && !this.config[campo]?.trim());
  }
  get mostrarGuardado(): boolean { return this.tipo !== 'informeResultados' || this.pestana !== 'credenciales'; }

  ngOnInit(): void { this.cargar(); }
  cargar(): void {
    this.cargando = true;
    this.configuracionValida = false;
    this.error = '';
    this.api.listar().pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: p => { this.plantillas = p; this.cargando = false; this.usarActiva(); this.cdr.markForCheck(); },
      error: () => { this.cargando = false; this.error = 'No se pudieron consultar las plantillas. Reintenta para editar con datos vigentes.'; this.cdr.markForCheck(); },
    });
  }
  async cambiar(tipo: TipoPlantilla): Promise<void> {
    if (this.guardando || this.cargando || tipo === this.tipo) return;
    if (this.modificado && !await this.confirmacion.confirmar({
      titulo: 'Cambiar plantilla', mensaje: 'Hay cambios sin guardar en esta plantilla.', textoConfirmar: 'Descartar y cambiar',
    })) return;
    this.tipo = tipo;
    this.pestana = 'textos';
    this.error = '';
    this.aviso = '';
    this.usarActiva();
  }
  usarActiva(): void {
    // No cargar una versión histórica inactiva como si fuera la vigente.
    const p = this.activa;
    try {
      if (!p) throw new Error('No existe plantilla activa');
      const config = JSON.parse(p.configuracionJson);
      if (!config || Array.isArray(config) || typeof config !== 'object') throw new Error('Configuración inválida');
      this.config = { ...config };
      if (this.tipo === 'informeResultados') this.config['contactoPie'] ??= this.config['piePagina'];
      this.configuracionValida = true;
    } catch {
      this.config = {};
      this.configuracionValida = false;
      this.error = p ? 'La configuración almacenada no se puede interpretar.' : 'No hay una plantilla activa disponible. No se modificó el historial.';
    }
    this.original = JSON.stringify(this.config);
  }
  async guardar(): Promise<void> {
    if (!this.puedeGuardar) return;
    if (!await this.confirmacion.confirmar({
      titulo: `Actualizar ${this.nombre}`,
      mensaje: 'Los cambios se utilizarán en futuras vistas previas y emisiones. Se conserva una versión anterior y no se modifica ningún PDF histórico.',
      textoConfirmar: 'Guardar cambios',
    })) return;
    const config: Record<string, string> = { ...this.config, titulo: this.tipo === 'solicitud' ? 'SOLICITUD' : this.tipo === 'cotizacion' ? 'OFERTA DE SERVICIOS' : 'INFORME DE RESULTADOS' };
    if (this.tipo === 'informeResultados') config['piePagina'] = config['contactoPie'];
    this.guardando = true;
    this.error = '';
    this.aviso = '';
    this.api.crear(this.tipo, this.nombre, config).pipe(
      switchMap(p => this.api.activar(p.id)), takeUntilDestroyed(this.destroy),
    ).subscribe({
      next: () => {
        this.guardando = false;
        this.aviso = `${this.nombre} actualizada. Los documentos anteriores permanecen intactos.`;
        this.cargar();
      },
      error: e => {
        this.guardando = false;
        this.error = e.error?.errors?.configuracionJson?.[0] ?? e.error?.title
          ?? 'No se pudo completar la actualización. Si se creó una versión, permanece inactiva; recarga para consultar el estado.';
        this.cdr.markForCheck();
      },
    });
  }
  urlImagen(campo: string): string | undefined {
    const valor = this.config[campo]?.trim();
    return valor ? `${valor.startsWith('/9j/') ? 'data:image/jpeg;base64,' : 'data:image/png;base64,'}${valor}` : undefined;
  }
  async imagen(campo: string, e: Event): Promise<void> {
    if (this.guardando || this.cargando) return;
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    this.error = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size === 0 || file.size > 2_000_000) {
      this.error = 'Elige una imagen PNG o JPEG de hasta 2 MB.';
      input.value = '';
      return;
    }
    try {
      const destino = this.config;
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binario = '';
      for (let i = 0; i < bytes.length; i += 8192) binario += String.fromCharCode(...bytes.subarray(i, i + 8192));
      destino[campo] = btoa(binario);
    } catch { this.error = 'No se pudo leer la imagen. Se conserva la imagen anterior.'; }
    input.value = '';
    this.cdr.markForCheck();
  }
}
