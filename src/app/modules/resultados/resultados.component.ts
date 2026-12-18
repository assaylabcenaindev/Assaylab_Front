import { NumeroLaboratorioPipe } from '../../shared/numero-laboratorio.pipe';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CorreccionResultado, FormularioResultado, PresentacionResultado } from '../../core/models/resultado.model';
import { AuthService } from '../../core/services/auth.service';
import { ResultadosService } from '../../core/services/resultados.service';
import { FechaAppPipe } from '../../shared/fecha-app.pipe';

@Component({
  selector: 'app-resultados',
  standalone: true,
  imports: [NumeroLaboratorioPipe, CommonModule, FormsModule, FechaAppPipe],
  templateUrl: './resultados.component.html',
  styleUrl: './resultados.component.css',
})
export class ResultadosComponent implements OnInit {
  private readonly superindices: Record<string, string> = {
    '-': '⁻', '+': '⁺', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  };
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ResultadosService);
  readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  ordenId = '';
  otAnalisisId = '';
  formulario?: FormularioResultado;
  valores: Record<string, string> = {};
  presentacion: PresentacionResultado = { origen: 'Manual' };
  etag = '';
  cargando = true;
  guardando = false;
  completando = false;
  corrigiendo = false;
  modoCorreccion = false;
  motivoCorreccion = '';
  conflicto = false;
  error = '';
  aviso = '';
  textoInforme = '';
  confirmarCierre = false;
  confirmarCorreccion = false;
  calculoVisible = false;
  resultadoPrevisualizado: string | null = null;
  private ultimoValorDirecto = '';
  resultadosDisponibles: {id: string; nombre: string; valor: string}[] = [];
  seleccionDependencias: Record<string,string> = {};
  mapeoAbierto = false;

  abrirMapeo(): void {
    if (!this.formulario) return;
    this.api.dependencias(this.formulario.resultadoId).subscribe({next: datos => {
      this.resultadosDisponibles = datos.disponibles;
      this.seleccionDependencias = datos.seleccionadas;
      this.mapeoAbierto = true;
      this.cdr.markForCheck();
    }, error: () => { this.error = 'No se pudieron consultar los resultados disponibles.'; this.cdr.markForCheck(); }});
  }

  get camposMapeo() {
    return (this.formulario?.formula?.dependencias ?? []).filter(d => d.analisisId === this.formulario?.analisis.id);
  }

  resultadoYaMapeado(campo: string, resultadoId: string): boolean {
    return this.camposMapeo.some(d => d.nombre !== campo && this.seleccionDependencias[d.nombre] === resultadoId);
  }

  guardarMapeo(): void {
    if (!this.formulario) return;
    const seleccion = Object.fromEntries(this.camposMapeo.map(d => [d.nombre, this.seleccionDependencias[d.nombre] ?? '']));
    if (Object.values(seleccion).some(v => !v) || new Set(Object.values(seleccion)).size !== this.camposMapeo.length) {
      this.error = 'Escoge un resultado distinto para cada campo.'; return;
    }
    this.api.mapearDependencias(this.formulario.resultadoId, seleccion).subscribe({next: () => {
      this.mapeoAbierto = false; this.cargar();
    }, error: respuesta => { this.error = respuesta.error?.title ?? 'No se pudo guardar el mapeo.'; this.cdr.markForCheck(); }});
  }

  get esFormulaCalculada(): boolean {
    return this.formulario?.formula?.tipoConfiguracion === 'formula';
  }

  get dependenciasPendientes(): string[] {
    return (this.formulario?.formula?.dependencias ?? [])
      .filter((dependencia) => !dependencia.valor)
      .map((dependencia) => dependencia.etiqueta);
  }

  get esFibraCeroProvisional(): boolean {
    const f = this.formulario;
    return !!f?.resultadoCalculado && f.formula?.expresion === 'fibra'
      && Number(f.resultadoCalculado.valor) === 0 && this.dependenciasPendientes.length > 0;
  }

  get valorBase(): string {
    if (this.modoCorreccion) return this.resultadoPrevisualizado ?? '';
    return this.formulario?.resultadoCalculado?.valor
      ?? (!this.esFormulaCalculada ? this.valores[this.formulario?.campos[0]?.clave ?? 'valor']?.trim() : '')
      ?? '';
  }

  get textoInformeValido(): boolean {
    const base = this.valorBase;
    const texto = this.textoInforme.trim();
    const visible = texto.includes(base) ? base : base.replace('.', ',');
    return !!base && !!texto && texto.includes(visible)
      && texto.replace(visible, visible === base ? '{resultado}' : '{resultado:coma}').length <= 50;
  }

  private plantillaInforme(): string {
    const base = this.valorBase;
    const visible = this.textoInforme.includes(base) ? base : base.replace('.', ',');
    return this.textoInforme.trim().replace(visible, visible === base ? '{resultado}' : '{resultado:coma}');
  }

  get expresionLegible(): string {
    return this.mostrarExpresion(this.formulario?.formula?.expresion ?? '');
  }

  mostrarExpresion(expresion: string): string {
    const formula = this.formulario?.formula;
    const nombres = [
      ...(formula?.variables ?? []),
      ...(formula?.constantes ?? []),
      ...(formula?.dependencias ?? []),
      ...(formula?.calculosDerivados ?? []),
      ...(this.formulario?.campos ?? []).map((campo) => ({ nombre: campo.clave, etiqueta: campo.etiqueta })),
    ];
    const etiquetas = new Map(nombres.map(({ nombre, etiqueta }) => [nombre, this.etiquetaVisible(etiqueta)]));
    formula?.variables?.forEach(v => etiquetas.set(v.nombre, `${v.etiqueta} (valor que ingresa analista)`));
    formula?.constantes?.forEach(v => etiquetas.set(v.nombre, `${v.etiqueta} (${v.valor.replace('.', ',')})`));
    formula?.dependencias?.forEach(v => etiquetas.set(v.nombre, v.etiqueta.includes('Nombre Fórmula:') ? v.etiqueta : `${v.etiqueta} (Nombre Fórmula: / Resultado: ${v.valor ?? ''})`));
    return expresion.replace(/\b[A-Za-z][A-Za-z0-9_]*\b/g, (nombre) => etiquetas.get(nombre) ?? nombre);
  }

  etiquetaVisible(etiqueta: string): string {
    return etiqueta.replace(/\s*\([A-Z]{1,3}\d+\)/g, '').trim();
  }

  ngOnInit(): void {
    this.ordenId = this.route.snapshot.paramMap.get('ordenId') ?? '';
    this.otAnalisisId = this.route.snapshot.paramMap.get('otAnalisisId') ?? '';
    this.cargar();
  }

  get faltanRequeridos(): boolean {
    return !!this.formulario?.campos.some(
      (campo) => campo.requerido && !this.valores[campo.clave]?.trim(),
    );
  }

  get resultadoCompletado(): boolean {
    return this.formulario?.estado.trim().toLocaleLowerCase() === 'completado';
  }

  get puedeCorregir(): boolean {
    const usuario = this.auth.getCurrentUser();
    return this.resultadoCompletado && this.formulario?.correccionPermitida !== false
      && !!usuario && (
        this.auth.tienePermiso('RESULTADO_CORREGIR')
        || (this.auth.tienePermiso('RESULTADO_REGISTRAR') && !!this.formulario?.completadoPor?.id
          && this.formulario.completadoPor.id === usuario.id)
      );
  }

  get unidadResultado(): string {
    return this.formulario?.resultadoCalculado?.unidad
      || this.formulario?.formula?.unidadResultado
      || this.formulario?.campos[0]?.unidad || 'Sin unidad';
  }

  volverAOrden(): void {
    void this.router.navigate(['/ordenes-analista'], { queryParams: { ordenId: this.ordenId } });
  }

  cargar(): void {
    if (!this.ordenId || !this.otAnalisisId) {
      this.cargando = false;
      this.error = 'La orden o el análisis no son válidos.';
      return;
    }
    this.cargando = true;
    this.error = '';
    this.api.obtener(this.ordenId, this.otAnalisisId).subscribe({
      next: ({ formulario, etag }) => this.actualizar(formulario, etag),
      error: (respuesta) => {
        this.cargando = false;
        this.error =
          respuesta.status === 403
            ? 'No tienes acceso a este resultado.'
            : respuesta.status === 409
              ? 'Este análisis aún no tiene una fórmula activa disponible.'
              : 'No se pudo cargar el formulario de resultados.';
        this.cdr.markForCheck();
      },
    });
  }

  guardar(abrirResumen = false): void {
    if (!this.formulario || this.guardando || !this.etag) return;
    if (abrirResumen && !this.textoInformeValido) {
      this.error = 'El texto del informe debe conservar el resultado calculado o medido. Puedes añadir texto antes y después.';
      return;
    }
    if (abrirResumen) {
      this.presentacion.operador = null;
      this.presentacion.incertidumbre = null;
      this.presentacion.simbolo = this.plantillaInforme();
    }
    this.guardando = true;
    this.error = '';
    this.aviso = '';
    this.conflicto = false;
    this.api
      .guardar(
        this.formulario.resultadoId,
        this.valores,
        this.etag,
        this.formulario.formula?.id,
        this.presentacion,
      )
      .subscribe({
        next: ({ formulario, etag }) => {
          this.actualizar(formulario, etag);
          this.guardando = false;
          this.calculoVisible = true;
          this.confirmarCierre = abrirResumen;
          this.aviso = abrirResumen ? '' : 'Resultado calculado y avance guardado. Revisa cómo se verá en el informe.';
          this.cdr.markForCheck();
        },
        error: (respuesta) => this.manejarError(respuesta),
      });
  }

  completar(): void {
    if (!this.formulario || this.completando || this.faltanRequeridos || !this.etag || !this.confirmarCierre) return;
    this.completando = true;
    this.error = '';
    this.api.completar(this.ordenId, this.otAnalisisId, this.etag).subscribe({
      next: () => {
        this.completando = false;
        this.confirmarCierre = false;
        this.volverAOrden();
      },
      error: (respuesta) => this.manejarError(respuesta),
    });
  }

  volverAEditar(): void {
    this.confirmarCierre = false;
    this.confirmarCorreccion = false;
  }

  iniciarCorreccion(): void {
    if (!this.resultadoCompletado || !this.puedeCorregir) return;
    this.modoCorreccion = true;
    this.calculoVisible = false;
    this.resultadoPrevisualizado = null;
    this.confirmarCorreccion = false;
    this.motivoCorreccion = '';
    this.error = '';
    this.aviso = '';
  }

  cancelarCorreccion(): void {
    this.modoCorreccion = false;
    this.confirmarCorreccion = false;
    this.resultadoPrevisualizado = null;
    this.motivoCorreccion = '';
    if (this.formulario) this.actualizar(this.formulario, this.etag);
  }

  corregir(): void {
    if (!this.puedeCorregir || !this.formulario || this.corrigiendo || this.faltanRequeridos || !this.etag
      || !this.motivoCorreccion.trim() || !this.confirmarCorreccion || !this.calculoVisible) return;
    if (this.textoInforme && !this.textoInformeValido) {
      this.error = 'Revisa el texto del resultado que se mostrará en el informe.';
      return;
    }
    if (this.textoInforme) {
      this.presentacion.operador = null;
      this.presentacion.incertidumbre = null;
      this.presentacion.simbolo = this.plantillaInforme();
    }
    this.corrigiendo = true;
    this.error = '';
    this.aviso = '';
    this.api.corregir(
      this.formulario.resultadoId,
      this.motivoCorreccion.trim(),
      this.valores,
      this.etag,
      this.presentacion,
    ).subscribe({
      next: ({ formulario, etag }) => {
        this.actualizar(formulario, etag);
        this.corrigiendo = false;
        this.modoCorreccion = false;
        this.confirmarCorreccion = false;
        this.resultadoPrevisualizado = null;
        this.motivoCorreccion = '';
        this.aviso = 'Corrección registrada con trazabilidad.';
        this.cdr.markForCheck();
        this.volverAOrden();
      },
      error: (respuesta) => this.manejarError(respuesta),
    });
  }

  previsualizarCorreccion(): void {
    if (!this.formulario || !this.modoCorreccion || this.faltanRequeridos || this.guardando || !this.etag) return;
    this.guardando = true;
    this.error = '';
    this.confirmarCorreccion = false;
    this.api.previsualizarCorreccion(this.formulario.resultadoId, this.valores, this.etag).subscribe({
      next: ({ valor }) => {
        this.guardando = false;
        this.resultadoPrevisualizado = valor;
        this.calculoVisible = true;
        this.textoInforme = this.renderizarTextoResultado(valor ?? '', this.presentacion);
        this.aviso = 'Cálculo revisado. Completa la presentación y revisa el resumen antes de registrar la corrección.';
        this.cdr.markForCheck();
      },
      error: (respuesta) => this.manejarError(respuesta),
    });
  }

  revisarCorreccion(): void {
    if (!this.modoCorreccion || !this.calculoVisible || !this.motivoCorreccion.trim() || !this.textoInformeValido) {
      this.error = 'Calcula el resultado, conserva el valor base en el texto y explica el motivo antes de revisar.';
      return;
    }
    this.error = '';
    this.confirmarCorreccion = true;
  }

  identificar(_: number, campo: { clave: string }): string {
    return campo.clave;
  }

  estadoLegible(estado: string): string {
    return estado
      .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replaceAll('_', ' ')
      .toLowerCase()
      .replace(/^./, (letra) => letra.toUpperCase());
  }

  seleccionarOperador(operador: '<' | '>' | '≤' | '≥' | ''): void {
    this.presentacion.operador = operador;
  }

  insertarValor(clave: string, editor: HTMLInputElement, texto: string): void {
    const actual = this.valores[clave] ?? '';
    const insercion = this.insertarEnCursor(actual, editor, texto);
    this.valores[clave] = this.prepararResultado(insercion.valor);
    if (this.modoCorreccion) this.invalidarPrevisualizacion();
    this.sincronizarResultadoDirecto(this.valores[clave]);
    this.restaurarCursor(editor, insercion.cursor);
  }

  insertarTexto(editor: HTMLTextAreaElement, texto: string): void {
    const inicio = editor.selectionStart ?? this.textoInforme.length;
    const fin = editor.selectionEnd ?? inicio;
    this.textoInforme = `${this.textoInforme.slice(0, inicio)}${texto}${this.textoInforme.slice(fin)}`;
    queueMicrotask(() => { editor.focus(); editor.setSelectionRange(inicio + texto.length, inicio + texto.length); });
  }

  alCambiarValor(clave: string, nuevo: string): void {
    if (this.modoCorreccion) {
      this.invalidarPrevisualizacion();
      if (!this.esFormulaCalculada) this.sincronizarResultadoDirecto(nuevo);
      return;
    }
    if (this.esFormulaCalculada) {
      this.calculoVisible = false;
      return;
    }
    this.sincronizarResultadoDirecto(nuevo);
  }

  escribirExponente(evento: KeyboardEvent, editor: HTMLInputElement | HTMLTextAreaElement, clave?: string): void {
    if (!/^[0-9]$/.test(evento.key) || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    const inicio = editor.selectionStart ?? 0;
    const previo = editor.value.slice(0, inicio);
    if (!/×10[⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹]*$/.test(previo)) return;
    evento.preventDefault();
    const superindice = this.aSuperindice(evento.key);
    if (clave) this.insertarValor(clave, editor as HTMLInputElement, superindice);
    else {
      this.insertarTexto(editor as HTMLTextAreaElement, superindice);
    }
  }

  normalizarTextoInforme(): void {
    this.textoInforme = this.normalizarNotacion(this.textoInforme);
  }

  cambiarExponente(editor: HTMLTextAreaElement, exponente: string): void {
    const inicio = editor.selectionStart ?? this.textoInforme.length;
    const antes = this.textoInforme.slice(0, inicio);
    const coincidencia = antes.match(/×10[⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹]*$/);
    if (coincidencia) {
      this.textoInforme = `${antes.slice(0, -coincidencia[0].length)}×10${this.aSuperindice(exponente)}${this.textoInforme.slice(inicio)}`;
      return;
    }
    this.insertarTexto(editor, `×10${this.aSuperindice(exponente)}`);
  }

  insertarPresentacion(
    campo: 'incertidumbre' | 'simbolo' | 'referencia',
    editor: HTMLInputElement,
    texto: string,
  ): void {
    const actual = this.presentacion[campo] ?? '';
    const insercion = this.insertarEnCursor(actual, editor, texto);
    this.presentacion[campo] = this.normalizarNotacion(insercion.valor);
    this.restaurarCursor(editor, insercion.cursor);
  }

  pegarValor(evento: ClipboardEvent, clave: string, editor: HTMLInputElement): void {
    const texto = evento.clipboardData?.getData('text');
    if (texto === undefined) return;
    evento.preventDefault();
    this.insertarValor(clave, editor, texto);
  }

  pegarPresentacion(
    evento: ClipboardEvent,
    campo: 'incertidumbre' | 'simbolo' | 'referencia',
    editor: HTMLInputElement,
  ): void {
    const texto = evento.clipboardData?.getData('text');
    if (texto === undefined) return;
    evento.preventDefault();
    this.insertarPresentacion(campo, editor, texto);
  }

  normalizarValor(clave: string): void {
    this.valores[clave] = this.prepararResultado(this.valores[clave] ?? '');
    this.sincronizarResultadoDirecto(this.valores[clave]);
  }

  normalizarPresentacion(campo: 'incertidumbre' | 'simbolo' | 'referencia'): void {
    const valor = this.presentacion[campo];
    if (valor != null) this.presentacion[campo] = this.normalizarNotacion(valor);
  }

  normalizarNotacion(valor: string): string {
    return valor
      .replace(/<=/g, '≤')
      .replace(/>=/g, '≥')
      .replace(/\+\s*\/\s*-/g, '±')
      .replace(/(\d(?:[.,]\d+)?)\s*[xX*]\s*10\s*\^\s*([+-]?\d+)/g,
        (_, mantisa: string, exponente: string) => `${mantisa}×10${this.aSuperindice(exponente)}`)
      .replace(/(\d(?:[.,]\d+)?)\s*[xX*]\s*10\s*([⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, '$1×10$2')
      .replace(/(\d(?:[.,]\d+)?)\s*[eE]\s*([+-]?\d+)/g,
        (_, mantisa: string, exponente: string) => `${mantisa}×10${this.aSuperindice(exponente)}`)
      .replace(/\s*×\s*10\s*/g, '×10')
      .trim();
  }

  esCapturaDirecta(): boolean {
    return this.formulario?.formula?.tipoConfiguracion === 'resultadoDirecto'
      || this.formulario?.tipoCaptura !== 'formula';
  }

  valorDeVersion(correccion: CorreccionResultado, anterior: boolean): string {
    const valores = anterior ? correccion.valoresAnteriores : correccion.valoresNuevos;
    return (anterior ? correccion.valorCalculadoAnterior : correccion.valorCalculadoNuevo)
      || valores[this.formulario?.campos[0]?.clave ?? 'valor'] || 'Sin valor';
  }

  textoDeVersion(correccion: CorreccionResultado, anterior: boolean): string {
    return this.renderizarTextoResultado(
      this.valorDeVersion(correccion, anterior),
      anterior ? correccion.presentacionAnterior : correccion.presentacionNueva,
    );
  }

  private renderizarTextoResultado(base: string, presentacion?: PresentacionResultado | null): string {
    if (!presentacion) return base;
    if (presentacion.simbolo?.includes('{resultado:coma}'))
      return presentacion.simbolo.replace('{resultado:coma}', base.replace('.', ','));
    if (presentacion.simbolo?.includes('{resultado}'))
      return presentacion.simbolo.replace('{resultado}', base);
    return `${presentacion.operador ? `${presentacion.operador} ` : ''}${base}${presentacion.incertidumbre ? ` (${presentacion.incertidumbre})` : ''}${presentacion.simbolo ? ` ${presentacion.simbolo}` : ''}`.trim();
  }

  private actualizar(formulario: FormularioResultado, etag: string): void {
    this.formulario = formulario;
    this.etag = etag;
    this.valores = Object.fromEntries(
      formulario.campos.map((campo) => [campo.clave, campo.valor ?? '']),
    );
    this.presentacion = {
      ...(formulario.presentacion ?? {
        origen: formulario.tipoCaptura === 'formula' ? 'Formula' : 'Manual',
        metodo: formulario.analisis.metodoNorma,
      }),
    };
    const base = formulario.resultadoCalculado?.valor
      ?? (formulario.formula?.tipoConfiguracion !== 'formula' ? formulario.campos[0]?.valor : '')
      ?? '';
    this.ultimoValorDirecto = base;
    this.textoInforme = this.renderizarTextoResultado(base, this.presentacion);
    this.calculoVisible = !!formulario.resultadoCalculado;
    this.resultadoPrevisualizado = null;
    this.cargando = false;
    this.conflicto = false;
    if (this.camposMapeo.length && !this.resultadoCompletado && this.dependenciasPendientes.length) this.abrirMapeo();
    this.cdr.markForCheck();
  }

  private invalidarPrevisualizacion(): void {
    this.calculoVisible = false;
    this.resultadoPrevisualizado = null;
    this.confirmarCorreccion = false;
  }

  private sincronizarResultadoDirecto(nuevo: string): void {
    if (this.esFormulaCalculada) return;
    if (!this.textoInforme || this.textoInforme === this.ultimoValorDirecto) {
      this.textoInforme = nuevo;
    }
    this.ultimoValorDirecto = nuevo;
  }

  private prepararResultado(valor: string): string {
    let normalizado = this.normalizarNotacion(valor);
    const incertidumbre = normalizado.match(/\(\s*U\s*:\s*([^)]+)\)/i);
    if (incertidumbre) {
      this.presentacion.incertidumbre = incertidumbre[1].trim();
      normalizado = normalizado.replace(incertidumbre[0], '').trim();
    }
    const operador = normalizado.match(/^(≤|≥|<|>)\s*/);
    if (operador) {
      this.presentacion.operador = operador[1];
      normalizado = normalizado.slice(operador[0].length);
    }
    const marca = normalizado.match(/\s*(\(\d+\))\s*$/);
    if (marca) {
      this.presentacion.simbolo = marca[1];
      normalizado = normalizado.slice(0, marca.index).trim();
    }
    return /^n\s*\/?\s*d$/i.test(normalizado) ? 'ND' : normalizado;
  }

  private insertarEnCursor(
    actual: string,
    editor: HTMLInputElement,
    texto: string,
  ): { valor: string; cursor: number } {
    const inicio = editor.selectionStart ?? actual.length;
    const fin = editor.selectionEnd ?? inicio;
    const normalizado = this.normalizarNotacion(texto);
    return {
      valor: `${actual.slice(0, inicio)}${normalizado}${actual.slice(fin)}`,
      cursor: inicio + normalizado.length,
    };
  }

  private restaurarCursor(editor: HTMLInputElement, posicion: number): void {
    queueMicrotask(() => {
      editor.focus();
      editor.setSelectionRange(posicion, posicion);
    });
  }

  private aSuperindice(exponente: string): string {
    return [...exponente].map((caracter) => this.superindices[caracter] ?? caracter).join('');
  }

  private manejarError(respuesta: { status?: number; error?: { mensaje?: string; title?: string; detail?: string } }): void {
    this.guardando = false;
    this.completando = false;
    this.corrigiendo = false;
    this.conflicto = respuesta.status === 412;
    this.error = this.conflicto
      ? 'Otra persona guardó cambios. Recarga los valores vigentes antes de continuar.'
      : respuesta.status === 422
        ? respuesta.error?.mensaje || 'Revisa los valores: el servidor no pudo validarlos o calcular el resultado.'
        : respuesta.error?.detail || respuesta.error?.title || respuesta.error?.mensaje || 'No se pudieron guardar los resultados.';
    this.cdr.markForCheck();
  }
}
