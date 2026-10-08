import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormArray, FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { SolicitudesService, SolicitudRespuesta, CasoEstudio, AnalisisCatalogo, SolicitudPayload, ClienteEntrada } from '../../core/services/solicitudes.service';

@Component({ selector: 'app-solicitud', standalone: true, imports: [CommonModule, FormsModule, ReactiveFormsModule], templateUrl: './solicitud.component.html', styleUrl: './solicitud.component.css' })
export class SolicitudComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly api = inject(SolicitudesService);
  readonly formulario = this.fb.nonNullable.group({
    cliente: this.fb.nonNullable.group({ identificacion: ['', [Validators.required, Validators.pattern(/^\d{10,13}$/)]], razonSocial: ['', Validators.required], email: ['', Validators.email], telefono: [''], direccion: [''] }),
    tipoServicio: [''], muestras: this.fb.array([this.nuevaMuestra()]), analisisIds: this.fb.nonNullable.control<string[]>([]),
  });
  casos: CasoEstudio[] = []; analisis: AnalisisCatalogo[] = []; solicitudes: SolicitudRespuesta[] = [];
  casoSeleccionado = ''; filtro = ''; cargando = false; cargandoSolicitud = false; guardando = false; aviso = ''; error = ''; faltantes: string[] = [];
  editando?: SolicitudRespuesta;
  get muestras(): FormArray { return this.formulario.controls.muestras; }
  get seleccionados(): string[] { return this.formulario.controls.analisisIds.value; }
  ngOnInit(): void { this.api.casos().subscribe({ next: (x) => this.casos = x, error: () => this.error = 'No se pudieron cargar los casos de estudio.' }); }
  nuevaMuestra() { return this.fb.nonNullable.group({ nombre: ['', Validators.required], matriz: [''], cantidad: [''], observaciones: [''] }); }
  agregarMuestra(): void { this.muestras.push(this.nuevaMuestra()); }
  quitarMuestra(i: number): void { if (this.muestras.length > 1) this.muestras.removeAt(i); }
  cambiarCaso(): void { this.analisis = []; this.formulario.controls.analisisIds.setValue([]); if (this.casoSeleccionado) this.api.analisisPorCaso(this.casoSeleccionado).subscribe({ next: (x) => this.analisis = x, error: () => this.error = 'No se pudieron cargar los análisis del caso.' }); }
  alternarAnalisis(id: string, marcado: boolean): void { const ids = new Set(this.seleccionados); marcado ? ids.add(id) : ids.delete(id); this.formulario.controls.analisisIds.setValue([...ids]); }
  estaSeleccionado(id: string): boolean { return this.seleccionados.includes(id); }
  guardarBorrador(): void { this.guardar(); }
  validar(): void { this.faltantes = []; if (!this.editando) { this.error = 'Guarda primero el borrador para validar la solicitud.'; return; } this.api.validar(this.editando.id).subscribe({ next: (r) => { this.faltantes = r.faltantes; this.aviso = r.completa ? 'Solicitud completa.' : 'Solicitud incompleta; revisa los campos indicados.'; }, error: () => this.error = 'No se pudo validar la solicitud.' }); }
  guardar(): void {
    this.error = ''; this.aviso = ''; this.formulario.markAllAsTouched(); if (this.formulario.controls.cliente.invalid || this.muestras.invalid) { this.error = 'Completa los campos obligatorios antes de guardar.'; return; }
    this.guardando = true; const payload = this.formulario.getRawValue() as SolicitudPayload;
    const llamada = this.editando ? this.api.actualizar(this.editando.id, this.editando.version, payload) : this.api.crear(payload);
    llamada.subscribe({ next: (r) => { this.editando = r; this.agregarListado(r); this.guardando = false; this.aviso = `Borrador ${r.numeroOrden} guardado.`; }, error: (e) => { this.guardando = false; this.error = e.status === 412 ? 'La solicitud cambió en otra sesión; recárgala antes de editar.' : 'No se pudo guardar la solicitud.'; } });
  }
  editar(s: SolicitudRespuesta): void {
    this.aplicarSolicitud(s);
    this.cargandoSolicitud = true;
    this.api.obtener(s.id).subscribe({
      next: (persistida) => { this.aplicarSolicitud(persistida); this.cargandoSolicitud = false; },
      error: () => { this.cargandoSolicitud = false; this.aviso = `Editando ${s.numeroOrden}. No se pudo refrescar el borrador; verifica la versión antes de guardar.`; },
    });
  }
  private aplicarSolicitud(s: SolicitudRespuesta): void {
    this.editando = s;
    // Older API responses only expose clienteId; preserve current client values.
    const cliente: Partial<ClienteEntrada> = s.cliente ?? this.formulario.controls.cliente.getRawValue();
    this.formulario.patchValue({ cliente, tipoServicio: s.tipoServicio ?? this.formulario.controls.tipoServicio.value, analisisIds: s.analisisIds });
    this.muestras.clear();
    s.muestras.forEach((m) => this.muestras.push(this.fb.nonNullable.group({ nombre: [m.nombre, Validators.required], matriz: [m.matriz ?? ''], cantidad: [m.cantidad ?? ''], observaciones: [m.observaciones ?? ''] })));
    this.agregarListado(s);
    this.aviso = `Editando ${s.numeroOrden}. Verifica los datos antes de actualizar.`;
  }
  get solicitudesFiltradas(): SolicitudRespuesta[] { const f = this.filtro.trim().toLowerCase(); return this.solicitudes.filter((s) => !f || s.numeroOrden.toLowerCase().includes(f) || s.estado.toLowerCase().includes(f)); }
  private agregarListado(s: SolicitudRespuesta): void { this.solicitudes = [s, ...this.solicitudes.filter((x) => x.id !== s.id)]; }
}
