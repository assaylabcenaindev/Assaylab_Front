import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  AbstractControl,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { concatMap, finalize, map, Subscription, timeout } from 'rxjs';
import {
  FormulaVersionRespuesta,
  FormulasService,
  CalculoDerivadoFormula,
  TipoConfiguracionFormula,
  VariableFormula,
  AnalisisCatalogoFormula, PaginaFormula, ResumenVarianteFormula, ResumenVersionFormula,
} from '../../../core/services/formulas.service';
import { ConfirmacionDobleComponent } from '../../../shared/components/confirmacion-doble/confirmacion-doble.component';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';

type AnalisisFormula = AnalisisCatalogoFormula;

type PestanaFormula = 'crear' | 'editar';

@Component({
  selector: 'app-formulas',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ConfirmacionDobleComponent],
  templateUrl: './formulas.component.html',
  styleUrl: './formulas.component.css',
})
export class FormulasComponent {
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly api = inject(FormulasService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly editoresConCursor = new WeakSet<HTMLTextAreaElement>();

  readonly formulario = this.fb.nonNullable.group({
    analisisId: ['', Validators.required],
    nombre: ['', [Validators.required, Validators.maxLength(200)]],
    expresion: ['', [Validators.required, Validators.maxLength(2000)]],
    unidadResultado: ['', [Validators.required, Validators.maxLength(50)]],
    escalaResultado: [4, [Validators.required, Validators.min(0), Validators.max(12)]],
    variables: this.fb.array([this.crearVariable()]),
    constantes: this.fb.array([]),
    dependencias: this.fb.array([]),
    calculosDerivados: this.fb.array([]),
    casosPrueba: this.fb.array([this.crearCasoPrueba()]),
  });

  catalogo: AnalisisFormula[] = [];
  analisis: AnalisisFormula[] = [];
  versiones: ResumenVersionFormula[] = [];
  variantesVisibles: ResumenVarianteFormula[] = [];
  paginaCatalogo?: PaginaFormula<AnalisisFormula>;
  paginaEdicion?: PaginaFormula<AnalisisFormula>;
  paginaHistorial?: PaginaFormula<ResumenVersionFormula>;
  paginaDependencias?: PaginaFormula<AnalisisFormula>;
  dependenciaSeleccionada?: number;
  filtroDependencia = '';
  cargandoLista = false;
  cargandoHistorial = false;
  private seleccionado?: AnalisisFormula;
  private peticionLista?: Subscription;
  private peticionHistorial?: Subscription;
  private peticionEditor?: Subscription;
  valoresPrueba: Record<string, string> = {};
  versionPrueba?: FormulaVersionRespuesta;
  resultadoPrueba = '';
  casosValidacion: { nombre: string; resultado: string; esperado: string; aprobado: boolean }[] =
    [];
  valoresCasos: Record<number, Record<string, string>> = {};
  versionBase?: number;
  cargando = false;
  guardando = false;
  procesandoId?: string;
  formulaRetiro?: ResumenVersionFormula;
  error = '';
  aviso = '';
  pestana: PestanaFormula = 'crear';
  selectorAbierto = false;
  tipoSelectorAbierto = false;
  selectorVarianteAbierto = false;
  analisisParaVariante?: AnalisisFormula;
  varianteSeleccionadaId?: string;
  analisisPendiente?: AnalisisFormula;
  tipoCreacion: TipoConfiguracionFormula = 'formula';
  filtroSelector = '';
  filtroEdicion = '';
  precioMinimo: number | null = null;
  precioMaximo: number | null = null;
  editorAbierto = false;
  confirmacionAbierta = false;
  confirmacionTexto = '';
  simulacionExitosa = false;
  simulacionBorradorResultado = '';
  simulando = false;
  pasoEditor = 1;
  errorExpresionFinal = '';
  erroresCalculosDerivados: Record<number, string> = {};
  readonly pasosEditor = [
    { numero: 1, titulo: 'Resultado', detalle: 'Unidad y precisión' },
    { numero: 2, titulo: 'Campos', detalle: 'Datos del analista' },
    { numero: 3, titulo: 'Valores fijos', detalle: 'Constantes del método' },
    { numero: 4, titulo: 'Cálculo', detalle: 'Expresión matemática' },
    { numero: 5, titulo: 'Prueba final', detalle: 'Simular y publicar' },
  ];

  get variables(): FormArray {
    return this.formulario.controls.variables;
  }
  get constantes(): FormArray {
    return this.formulario.controls.constantes;
  }
  get dependencias(): FormArray {
    return this.formulario.controls.dependencias;
  }
  get casosPrueba(): FormArray {
    return this.formulario.controls.casosPrueba;
  }
  get calculosDerivados(): FormArray {
    return this.formulario.controls.calculosDerivados;
  }

  cantidadResultados(): number {
    return this.calculosDerivados.getRawValue().filter((calculo) => calculo.esResultado).length || 1;
  }

  buscarLista(tipo: 'crear' | 'editar' | 'dependencia', pagina = 1): void {
    this.peticionLista?.unsubscribe();
    this.error = '';
    this.cargandoLista = true;
    const filtro = tipo === 'crear' ? this.filtroSelector : tipo === 'editar' ? this.filtroEdicion : this.filtroDependencia;
    const precio = (valor: string | number | null) => valor === null || String(valor).trim() === ''
      ? undefined : Number(String(valor).replace(',', '.'));
    const minimo = tipo === 'crear' ? precio(this.precioMinimo) : undefined;
    const maximo = tipo === 'crear' ? precio(this.precioMaximo) : undefined;
    if ((minimo !== undefined && !Number.isFinite(minimo)) || (maximo !== undefined && !Number.isFinite(maximo))) {
      this.cargandoLista = false;
      this.error = 'Ingresa precios válidos.';
      return;
    }
    this.peticionLista = this.api.buscarCatalogo(pagina, filtro, tipo === 'editar', minimo, maximo)
      .pipe(timeout(15000), takeUntilDestroyed(this.destroyRef), finalize(() => {
        this.cargandoLista = false;
        this.cdr.markForCheck();
      })).subscribe({
        next: (respuesta) => {
          if (tipo === 'editar') { this.paginaEdicion = respuesta; this.analisis = respuesta.items; }
          else if (tipo === 'crear') { this.paginaCatalogo = respuesta; this.catalogo = respuesta.items; }
          else this.paginaDependencias = respuesta;
        },
        error: () => { this.error = 'No pudimos cargar los análisis. Vuelve a buscar.'; },
      });
  }

  cambiarPestana(pestana: PestanaFormula): void {
    this.cancelarLecturasEditor();
    this.pestana = pestana;
    this.editorAbierto = false;
    this.selectorAbierto = false;
    this.tipoSelectorAbierto = false;
    this.selectorVarianteAbierto = false;
    this.analisisParaVariante = undefined;
    this.varianteSeleccionadaId = undefined;
    this.analisisPendiente = undefined;
    this.tipoCreacion = 'formula';
    this.limpiarPruebaVersion();
    this.error = '';
    this.aviso = '';
    this.pasoEditor = 1;
    if (pestana === 'editar') this.buscarLista('editar');
  }

  abrirSelector(): void {
    this.tipoSelectorAbierto = false;
    this.analisisPendiente = undefined;
    this.selectorAbierto = true;
    this.filtroSelector = '';
    this.precioMinimo = null;
    this.precioMaximo = null;
    this.buscarLista('crear');
  }

  cerrarSelector(): void {
    this.peticionLista?.unsubscribe();
    this.selectorAbierto = false;
  }

  seleccionarDesdePanel(item: AnalisisFormula): void {
    if (this.pestana === 'editar') {
      this.selectorAbierto = false;
      this.abrirEdicion(item);
      return;
    }
    this.selectorAbierto = false;
    this.varianteSeleccionadaId = undefined;
    this.analisisPendiente = item;
    this.tipoSelectorAbierto = true;
  }

  elegirTipo(tipo: TipoConfiguracionFormula): void {
    const item = this.analisisPendiente;
    if (!item) return;
    this.seleccionado = item;
    this.tipoCreacion = tipo;
    this.errorVersionBase = '';
    this.formulario.controls.analisisId.setValue(item.id);
    this.formulario.controls.nombre.setValue(item.nombre ?? '');
    this.tipoSelectorAbierto = false;
    this.editorAbierto = true;
    this.seleccionarAnalisis();
    if (tipo === 'resultadoDirecto') {
      this.formulario.controls.unidadResultado.setValue(item.unidad ?? '');
    }
    this.enfocarPasoActual();
  }

  cancelarTipo(): void {
    this.tipoSelectorAbierto = false;
    this.analisisPendiente = undefined;
  }

  crearOtraVariante(item: AnalisisFormula): void {
    this.varianteSeleccionadaId = undefined;
    this.analisisPendiente = item;
    this.tipoSelectorAbierto = true;
    this.error = '';
    this.aviso = '';
  }

  analisisSeleccionado(): AnalisisFormula | undefined {
    return this.seleccionado?.id === this.formulario.controls.analisisId.value ? this.seleccionado : undefined;
  }

  abrirEdicion(item: AnalisisFormula): void {
    this.peticionEditor?.unsubscribe();
    this.analisisParaVariante = item;
    this.variantesVisibles = [];
    this.selectorVarianteAbierto = true;
    this.error = '';
    this.peticionEditor = this.api.variantes(item.id).pipe(timeout(15000),
      takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (variantes) => {
        this.variantesVisibles = variantes;
        if (variantes.length === 1) queueMicrotask(() => {
          if (this.analisisParaVariante?.id === item.id && this.selectorVarianteAbierto) this.abrirVariante(item, variantes[0].id);
        });
        this.cdr.markForCheck();
      },
      error: () => { this.error = 'No pudimos cargar las variantes.'; this.cdr.markForCheck(); },
    });
  }

  cerrarVariantes(): void {
    this.peticionEditor?.unsubscribe();
    this.selectorVarianteAbierto = false;
    this.analisisParaVariante = undefined;
  }

  abrirVariante(item: AnalisisFormula, varianteId: string): void {
    this.cerrarVariantes();
    this.seleccionado = item;
    this.varianteSeleccionadaId = varianteId;
    this.formulario.controls.analisisId.setValue(item.id);
    this.versiones = [];
    this.paginaHistorial = undefined;
    this.editorAbierto = true;
    this.limpiarPruebaVersion();
    this.cargarVersiones(item.id);
    const version = this.variantesVisibles.find(variante => variante.id === varianteId);
    if (version) this.cargarBase(version.actual.id);
  }

  errorVersionBase = '';

  cargarBase(id: string): void {
    this.peticionEditor?.unsubscribe();
    this.errorVersionBase = '';
    this.cargando = true;
    this.peticionEditor = this.api.obtenerVersion(id).pipe(timeout(15000),
      takeUntilDestroyed(this.destroyRef), finalize(() => {
        this.cargando = false;
        this.cdr.markForCheck();
      })).subscribe({
      next: (version) => this.aplicarVersionBase(version),
      error: () => { this.errorVersionBase = 'No pudimos cargar la definición. Selecciona una versión del historial.'; },
    });
  }

  private aplicarVersionBase(version: FormulaVersionRespuesta): void {
    if (version.tipoConfiguracion === 'resultadoDirecto') {
      this.tipoCreacion = 'resultadoDirecto';
      this.versionBase = version.numeroVersion;
      this.formulario.patchValue({
        analisisId: version.analisisId,
        nombre: version.nombre ?? this.seleccionado?.nombre ?? '',
        unidadResultado: version.unidadResultado,
      });
      this.aviso = `Resultado directo V${version.numeroVersion} cargado. Guarda para crear una nueva versión de esta variante.`;
    } else if (version.tipoConfiguracion === 'valorConstante') {
      this.tipoCreacion = 'valorConstante';
      this.versionBase = version.numeroVersion;
      this.formulario.patchValue({
        analisisId: version.analisisId,
        nombre: version.nombre ?? this.seleccionado?.nombre ?? '',
        unidadResultado: version.unidadResultado,
      });
      this.aviso = `Constante histórica V${version.numeroVersion}. Se conserva únicamente para trazabilidad y no se puede volver a crear ni editar.`;
    } else {
      this.tipoCreacion = 'formula';
      this.usarComoBase(version);
    }
    this.enfocarPasoActual(true);
  }

  cerrarEditor(): void {
    this.cancelarLecturasEditor();
    if (this.pestana === 'editar') this.buscarLista('editar');
    this.editorAbierto = false;
    this.selectorAbierto = false;
    this.tipoSelectorAbierto = false;
    this.selectorVarianteAbierto = false;
    this.analisisParaVariante = undefined;
    this.varianteSeleccionadaId = undefined;
    this.analisisPendiente = undefined;
    this.tipoCreacion = 'formula';
    this.limpiarPruebaVersion();
    this.error = '';
    this.aviso = '';
    this.pasoEditor = 1;
  }

  private cancelarLecturasEditor(): void {
    this.peticionLista?.unsubscribe();
    this.peticionHistorial?.unsubscribe();
    this.peticionEditor?.unsubscribe();
    this.dependenciaSeleccionada = undefined;
  }

  abrirDependencia(indice: number): void {
    this.dependenciaSeleccionada = indice;
    this.filtroDependencia = '';
    this.paginaDependencias = undefined;
    this.buscarLista('dependencia');
  }

  elegirDependencia(item: AnalisisFormula): void {
    if (this.dependenciaSeleccionada === undefined) return;
    const fila = this.dependencias.at(this.dependenciaSeleccionada);
    fila.patchValue({ analisisId: item.id, etiqueta: item.nombre, unidad: item.unidad });
    this.dependenciaSeleccionada = undefined;
    this.invalidarSimulacion();
  }

  private limpiarPruebaVersion(): void {
    this.versionPrueba = undefined;
    this.valoresPrueba = {};
    this.resultadoPrueba = '';
  }

  seleccionarAnalisis(): void {
    const id = this.formulario.controls.analisisId.value;
    const seleccionado = this.analisisSeleccionado();
    this.versionBase = undefined;
    this.formulario.patchValue({
      nombre: seleccionado?.nombre ?? '',
      expresion: '',
      unidadResultado: seleccionado?.unidad ?? '',
      escalaResultado: 4,
    });
    this.variables.clear();
    this.variables.push(this.crearVariable());
    this.constantes.clear();
    this.dependencias.clear();
    this.calculosDerivados.clear();
    this.casosPrueba.clear();
    this.casosPrueba.push(this.crearCasoPrueba());
    this.valoresCasos = {};
    this.versionPrueba = undefined;
    this.resultadoPrueba = '';
    this.casosValidacion = [];
    this.invalidarSimulacion();
    this.pasoEditor = 1;
    this.cargarVersiones(id);
  }

  guardarResultadoDirecto(): void {
    const analisisId = this.formulario.controls.analisisId.value;
    const nombre = this.formulario.controls.nombre.value.trim();
    const unidad = this.formulario.controls.unidadResultado.value.trim();
    if (!analisisId) {
      this.error = 'Selecciona el análisis que utilizará este resultado directo.';
      return;
    }
    if (!nombre) {
      this.error = 'Ingresa el nombre de la fórmula.';
      return;
    }
    if (nombre.length > 200) {
      this.error = 'El nombre de la fórmula admite hasta 200 caracteres.';
      return;
    }
    if (!unidad) {
      this.error = 'Ingresa la unidad de medición del resultado.';
      return;
    }
    if (this.guardando) return;
    this.guardando = true;
    this.error = '';
    this.aviso = '';
    this.api.crear({
      analisisId,
      nombre,
      tipoConfiguracion: 'resultadoDirecto',
      expresion: '',
      unidadResultado: unidad,
      escalaResultado: 12,
      variables: [],
      constantes: [],
      dependencias: [],
      calculosDerivados: [],
      casosPrueba: [],
      varianteId: this.varianteSeleccionadaId,
    }).subscribe({
      next: (version) => {
        this.guardando = false;
        this.aviso = `Resultado directo V${version.numeroVersion} guardado. En cada orden el analista ingresará su propio valor.`;
        this.editorAbierto = false;
        this.cargarVersiones(analisisId);
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.guardando = false;
        this.error = respuesta.error?.errors?.unidadResultado?.[0]
          ?? respuesta.error?.errors?.resultadoDirecto?.[0]
          ?? 'No se pudo guardar la configuración de resultado directo.';
        this.cdr.markForCheck();
      },
    });
  }

  irAlPaso(numero: number): void {
    if (numero < 1 || numero > 5 || numero > this.pasoEditor) return;
    this.pasoEditor = numero;
    this.error = '';
    this.enfocarPasoActual();
  }

  continuarPaso(): void {
    this.error = '';
    if (
      this.pasoEditor === 1 &&
      (this.formulario.controls.unidadResultado.invalid ||
        this.formulario.controls.escalaResultado.invalid)
    ) {
      this.error = 'Completa la unidad de medición y la cantidad de decimales para continuar.';
      return;
    }
    if (this.pasoEditor === 2 && this.variables.invalid) {
      this.variables.markAllAsTouched();
      this.error = 'Completa el nombre interno, el nombre visible y la unidad de todos los campos.';
      return;
    }
    if (this.pasoEditor === 3 && (this.constantes.invalid || this.dependencias.invalid)) {
      this.error = 'Completa los datos de apoyo antes de continuar.';
      return;
    }
    if (this.pasoEditor === 3 && this.variables.length === 0 && this.dependencias.length === 0) {
      this.error = 'Agrega al menos un campo de medición o un resultado de otro análisis.';
      return;
    }
    if (this.pasoEditor === 4 && !this.validarPasoCalculo()) return;
    this.pasoEditor = Math.min(5, this.pasoEditor + 1);
    this.enfocarPasoActual();
  }

  volverPaso(): void {
    this.pasoEditor = Math.max(1, this.pasoEditor - 1);
    this.error = '';
    this.enfocarPasoActual();
  }

  private enfocarPasoActual(incluirCabecera = false): void {
    window.setTimeout(() => {
      const destino = document.querySelector(
        incluirCabecera ? '.editor-formula' : '.paso-contenido',
      );
      destino?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  agregarVariable(): void {
    this.variables.push(this.crearVariable());
  }
  agregarConstante(): void {
    this.constantes.push(this.crearConstante());
  }
  agregarDependencia(): void {
    this.dependencias.push(this.crearDependencia());
  }
  agregarCasoPrueba(): void {
    this.casosPrueba.push(this.crearCasoPrueba());
  }
  agregarCalculoDerivado(): void {
    this.calculosDerivados.push(this.crearCalculoDerivado());
    this.invalidarSimulacion();
  }

  invalidarSimulacion(): void {
    this.simulacionExitosa = false;
    this.simulacionBorradorResultado = '';
  }

  bloquearEdicionManual(evento: Event): void {
    evento.preventDefault();
  }

  registrarCursor(editor: HTMLTextAreaElement): void {
    this.editoresConCursor.add(editor);
  }

  agregarToken(token: string, editor?: HTMLTextAreaElement): void {
    this.insertarTokenEnCursor(this.formulario.controls.expresion, token, editor);
    this.errorExpresionFinal = '';
    this.invalidarSimulacion();
  }

  agregarTokenCalculo(indice: number, token: string, editor?: HTMLTextAreaElement): void {
    const control = this.calculosDerivados.at(indice).get('expresion');
    if (!control) return;
    this.insertarTokenEnCursor(control, token, editor);
    delete this.erroresCalculosDerivados[indice];
    this.invalidarSimulacion();
  }

  private insertarTokenEnCursor(
    control: AbstractControl,
    token: string,
    editor?: HTMLTextAreaElement,
  ): void {
    const actual = String(control.value ?? '');
    const cursorActivo = !!editor && this.editoresConCursor.has(editor);
    let inicio = cursorActivo ? editor.selectionStart : actual.length;
    let fin = cursorActivo ? editor.selectionEnd : inicio;
    const operadorBinario = ['+', '-', '*', '/'].includes(token);

    // Al reemplazar un operador, absorbe los espacios que lo rodean para no
    // producir expresiones con espacios duplicados (por ejemplo: "a  *  b").
    if (operadorBinario) {
      while (inicio > 0 && /\s/.test(actual[inicio - 1])) inicio--;
      while (fin < actual.length && /\s/.test(actual[fin])) fin++;
    }

    const anterior = actual.slice(0, inicio);
    const posterior = actual.slice(fin);
    const esIdentificador = /^[A-Za-z_][A-Za-z0-9_]*$/.test(token);

    let insercion = operadorBinario
      ? `${anterior ? ' ' : ''}${token}${posterior ? ' ' : ''}`
      : token;
    if (esIdentificador && /[A-Za-z0-9_)]\s*$/.test(anterior)) insercion = ` ${insercion}`;
    if (esIdentificador && /^\s*[A-Za-z0-9_(]/.test(posterior)) insercion = `${insercion} `;

    const nuevoValor = `${anterior}${insercion}${posterior}`;
    const nuevaPosicion = anterior.length + insercion.length;
    control.setValue(nuevoValor);
    control.markAsDirty();
    control.markAsTouched();

    if (editor) {
      queueMicrotask(() => {
        editor.focus();
        editor.setSelectionRange(nuevaPosicion, nuevaPosicion);
        this.registrarCursor(editor);
      });
    }
  }

  validarPasoCalculo(): boolean {
    this.formulario.controls.expresion.markAsTouched();
    this.calculosDerivados.markAllAsTouched();
    this.errorExpresionFinal = '';
    this.erroresCalculosDerivados = {};

    const base = new Set<string>([
      ...this.variables.getRawValue()
        .filter((variable) => variable.tipo !== 'texto')
        .map((variable) => variable.nombre.trim()),
      ...this.constantes.getRawValue().map((constante) => constante.nombre.trim()),
      ...this.dependencias.getRawValue().map((dependencia) => dependencia.nombre.trim()),
    ].filter(Boolean));

    this.calculosDerivados.getRawValue().forEach((calculo, indice) => {
      const mensaje = this.validarExpresionLocal(calculo.expresion, base);
      if (mensaje) this.erroresCalculosDerivados[indice] = mensaje;
      if (calculo.nombre.trim()) base.add(calculo.nombre.trim());
    });

    this.errorExpresionFinal = this.validarExpresionLocal(
      this.formulario.controls.expresion.value,
      base,
    );

    const invalido =
      this.formulario.controls.expresion.invalid ||
      this.calculosDerivados.invalid ||
      !!this.errorExpresionFinal ||
      Object.keys(this.erroresCalculosDerivados).length > 0;
    if (invalido) {
      this.error =
        this.errorExpresionFinal ||
        Object.values(this.erroresCalculosDerivados)[0] ||
        'Completa todos los datos del cálculo antes de continuar.';
      this.cdr.markForCheck();
      return false;
    }
    this.error = '';
    return true;
  }

  private validarExpresionLocal(expresion: string, permitidos: Set<string>): string {
    const texto = (expresion ?? '').trim();
    if (!texto) return 'Escribe una expresión matemática.';
    if (/[^A-Za-z0-9_+\-*/%().,\s]/.test(texto)) {
      return 'La expresión contiene un carácter no permitido.';
    }
    let balance = 0;
    for (const caracter of texto) {
      if (caracter === '(') balance += 1;
      if (caracter === ')') balance -= 1;
      if (balance < 0) return 'Hay un paréntesis de cierre sin su apertura.';
    }
    if (balance !== 0) return 'Falta cerrar uno o más paréntesis.';
    if (/(?:\/\s*\/|\*\s*\*|\*\s*\/|\/\s*\*|%\s*%)/.test(texto)) {
      return 'Hay operadores consecutivos que no forman un cálculo válido.';
    }
    if (/[+\-*/%]\s*$/.test(texto)) return 'La expresión no puede terminar con un operador.';

    const sinFunciones = texto.replace(/\b(?:ABS|MIN|MAX|ROUND)\s*\(/gi, '(');
    if (/(?:\d+(?:[.,]\d+)?|[A-Za-z_][A-Za-z0-9_]*|\))\s+(?:\d+(?:[.,]\d+)?|[A-Za-z_][A-Za-z0-9_]*|\()/.test(sinFunciones)) {
      return 'Falta un operador entre dos valores de la expresión.';
    }
    if (/\)\s*(?:\d|[A-Za-z_(])/.test(sinFunciones)) {
      return 'Falta un operador después de un paréntesis de cierre.';
    }

    const funciones = new Set(['ABS', 'MIN', 'MAX', 'ROUND']);
    const desconocidos = [...texto.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)]
      .filter((coincidencia) => {
        const identificador = coincidencia[0];
        const resto = texto.slice((coincidencia.index ?? 0) + identificador.length);
        if (funciones.has(identificador.toUpperCase()) && /^\s*\(/.test(resto)) return false;
        return !permitidos.has(identificador);
      })
      .map((coincidencia) => coincidencia[0]);
    if (desconocidos.length) {
      return `No se reconoce ${desconocidos[0]}. Selecciona un campo o una variable disponible.`;
    }
    return '';
  }

  expresionLegible(expresion: string | null | undefined): string {
    const etiquetas = new Map<string, string>();
    this.variables.getRawValue().forEach((item) => etiquetas.set(item.nombre, item.etiqueta || item.nombre));
    this.constantes.getRawValue().forEach((item) => etiquetas.set(item.nombre, item.etiqueta || item.nombre));
    this.dependencias.getRawValue().forEach((item) => etiquetas.set(item.nombre, item.etiqueta || item.nombre));
    this.calculosDerivados.getRawValue().forEach((item) => etiquetas.set(item.nombre, item.etiqueta || item.nombre));
    return (expresion ?? '').replace(/[A-Za-z_][A-Za-z0-9_]*/g, (token) => etiquetas.get(token) ?? token);
  }

  quitarCalculoDerivado(indice: number): void {
    this.calculosDerivados.removeAt(indice);
    this.invalidarSimulacion();
  }

  entradasParaCalculo(indice: number): { nombre: string; etiqueta: string }[] {
    const entradas = this.nombresEntradaFormulario().filter((x) => x.tipo !== 'texto')
      .map((x) => ({ nombre: x.nombre, etiqueta: x.etiqueta }));
    const anteriores = this.calculosDerivados.getRawValue().slice(0, indice)
      .map((x) => ({ nombre: x.nombre, etiqueta: x.etiqueta || x.nombre }));
    return [...entradas, ...anteriores];
  }

  calculosParaExpresion(): { nombre: string; etiqueta: string }[] {
    return this.calculosDerivados.getRawValue().filter((x) => x.nombre)
      .map((x) => ({ nombre: x.nombre, etiqueta: x.etiqueta || x.nombre }));
  }

  borrarTokenEnCursor(editor?: HTMLTextAreaElement): void {
    this.borrarToken(this.formulario.controls.expresion, editor);
    this.errorExpresionFinal = '';
  }

  borrarTokenCalculo(indice: number, editor?: HTMLTextAreaElement): void {
    const control = this.calculosDerivados.at(indice).get('expresion');
    if (!control) return;
    this.borrarToken(control, editor);
    delete this.erroresCalculosDerivados[indice];
  }

  private borrarToken(control: AbstractControl, editor?: HTMLTextAreaElement): void {
    const actual = String(control.value ?? '');
    const cursorActivo = !!editor && this.editoresConCursor.has(editor);
    let inicio = cursorActivo ? editor.selectionStart : actual.length;
    const fin = cursorActivo ? editor.selectionEnd : inicio;

    if (inicio === fin) {
      const anterior = actual.slice(0, inicio);
      const tokenAnterior = anterior.match(
        /(?:\s*[A-Za-z_][A-Za-z0-9_]*|\s*\d+(?:[.,]\d+)?|\s*[+\-*/%()])\s*$/,
      );
      inicio = tokenAnterior ? inicio - tokenAnterior[0].length : Math.max(0, inicio - 1);
    }

    if (inicio === fin) return;
    control.setValue(`${actual.slice(0, inicio)}${actual.slice(fin)}`);
    control.markAsDirty();
    control.markAsTouched();
    this.invalidarSimulacion();

    if (editor) {
      queueMicrotask(() => {
        editor.focus();
        editor.setSelectionRange(inicio, inicio);
        this.registrarCursor(editor);
      });
    }
  }

  limpiarExpresion(editor?: HTMLTextAreaElement): void {
    this.limpiarControl(this.formulario.controls.expresion, editor);
    this.errorExpresionFinal = '';
  }

  limpiarCalculo(indice: number, editor?: HTMLTextAreaElement): void {
    const control = this.calculosDerivados.at(indice).get('expresion');
    if (!control) return;
    this.limpiarControl(control, editor);
    delete this.erroresCalculosDerivados[indice];
  }

  private limpiarControl(control: AbstractControl, editor?: HTMLTextAreaElement): void {
    control.setValue('');
    control.markAsDirty();
    control.markAsTouched();
    this.invalidarSimulacion();

    if (editor) {
      queueMicrotask(() => {
        editor.focus();
        editor.setSelectionRange(0, 0);
        this.registrarCursor(editor);
      });
    }
  }

  quitarVariable(indice: number): void {
    this.variables.removeAt(indice);
    this.invalidarSimulacion();
  }
  quitarConstante(indice: number): void {
    this.constantes.removeAt(indice);
  }
  quitarDependencia(indice: number): void {
    this.dependencias.removeAt(indice);
  }
  quitarCasoPrueba(indice: number): void {
    if (this.casosPrueba.length > 1) this.casosPrueba.removeAt(indice);
    const copia = { ...this.valoresCasos };
    delete copia[indice];
    this.valoresCasos = copia;
  }

  moverVariable(indice: number, delta: number): void {
    const destino = indice + delta;
    if (destino < 0 || destino >= this.variables.length) return;
    const control = this.variables.at(indice);
    this.variables.removeAt(indice);
    this.variables.insert(destino, control);
  }

  nombresEntradaFormulario(): { nombre: string; etiqueta: string; unidad: string; tipo: 'decimal' | 'entero' | 'texto' }[] {
    const variables = this.variables.getRawValue().map((item) => ({
      nombre: item.nombre.trim(),
      etiqueta: item.etiqueta.trim() || item.nombre.trim(),
      unidad: item.unidad.trim(),
      tipo: item.tipo,
    }));
    const dependenciasDefinidas = this.dependencias.getRawValue() as {
      analisisId: string;
      nombre: string;
      etiqueta: string;
      unidad: string;
    }[];
    const dependencias = dependenciasDefinidas.map((item) => ({
      nombre: item.nombre.trim(),
      etiqueta: item.etiqueta.trim() || item.nombre.trim(),
      unidad: item.unidad.trim(),
      tipo: 'decimal' as const,
    }));
    return [...variables, ...dependencias].filter((item) => !!item.nombre);
  }

  actualizarValorCaso(indice: number, nombre: string, valor: string): void {
    this.valoresCasos = {
      ...this.valoresCasos,
      [indice]: { ...(this.valoresCasos[indice] ?? {}), [nombre]: valor },
    };
    this.invalidarSimulacion();
  }

  rastrearEntrada(indice: number, entrada: { nombre: string }): string {
    return `${indice}:${entrada.nombre}`;
  }

  esHumedadSeleccionada(): boolean {
    const seleccion = this.analisisSeleccionado();
    return !!seleccion && (seleccion.codigo.toLocaleLowerCase() === 'hum' || seleccion.nombre.toLocaleLowerCase().includes('humedad'));
  }

  resumenHumedad(indice: number): { etiqueta: string; replica1: string; replica2: string }[] {
    const valores = this.valoresCasos[indice] ?? {};
    const numero = (nombre: string): number | null => {
      const texto = (valores[nombre] ?? '').trim().replace(',', '.');
      if (!texto) return null;
      const valor = Number(texto);
      return Number.isFinite(valor) ? valor : null;
    };
    const mostrar = (valor: number | null, decimales = 4): string =>
      valor === null ? '—' : valor.toLocaleString('es-EC', { maximumFractionDigits: decimales });
    const caja1 = numero('pesoCaja1'); const caja2 = numero('pesoCaja2');
    const muestra1 = numero('pesoMuestra1'); const muestra2 = numero('pesoMuestra2');
    const cajaResiduo1 = numero('pesoCajaResiduo1'); const cajaResiduo2 = numero('pesoCajaResiduo2');
    const cajaMuestra1 = caja1 !== null && muestra1 !== null ? caja1 + muestra1 : null;
    const cajaMuestra2 = caja2 !== null && muestra2 !== null ? caja2 + muestra2 : null;
    const residuo1 = cajaMuestra1 !== null && cajaResiduo1 !== null ? cajaMuestra1 - cajaResiduo1 : null;
    const residuo2 = cajaMuestra2 !== null && cajaResiduo2 !== null ? cajaMuestra2 - cajaResiduo2 : null;
    const porcentaje1 = residuo1 !== null && muestra1 ? residuo1 / muestra1 * 100 : null;
    const porcentaje2 = residuo2 !== null && muestra2 ? residuo2 / muestra2 * 100 : null;
    return [
      { etiqueta: 'N.º de caja', replica1: valores['numeroCaja1'] || '—', replica2: valores['numeroCaja2'] || '—' },
      { etiqueta: 'Peso de caja', replica1: mostrar(caja1), replica2: mostrar(caja2) },
      { etiqueta: 'Peso de muestra', replica1: mostrar(muestra1), replica2: mostrar(muestra2) },
      { etiqueta: 'Peso de caja + muestra', replica1: mostrar(cajaMuestra1), replica2: mostrar(cajaMuestra2) },
      { etiqueta: 'Peso de caja + residuo', replica1: mostrar(cajaResiduo1), replica2: mostrar(cajaResiduo2) },
      { etiqueta: 'Peso de residuo', replica1: mostrar(residuo1), replica2: mostrar(residuo2) },
      { etiqueta: '% Humedad', replica1: mostrar(porcentaje1, 2), replica2: mostrar(porcentaje2, 2) },
    ];
  }

  valorHumedad(indice: number, nombre: string): string {
    return this.valoresCasos[indice]?.[nombre] ?? '';
  }

  actualizarHumedad(indice: number, nombre: string, evento: Event): void {
    this.actualizarValorCaso(indice, nombre, (evento.target as HTMLInputElement).value);
  }

  simularBorrador(): void {
    this.formulario.markAllAsTouched();
    if (!this.validarPasoCalculo()) {
      this.pasoEditor = 4;
      this.enfocarPasoActual();
      return;
    }
    const entradas = this.nombresEntradaFormulario();
    const valores = this.valoresCasos[0] ?? {};
    if (
      this.formulario.invalid ||
      entradas.some((entrada) => !(valores[entrada.nombre] ?? '').trim())
    ) {
      this.error =
        'Completa la fórmula y todos los valores del primer caso para ejecutar la simulación.';
      return;
    }
    this.simulando = true;
    this.error = '';
    this.api.simular(this.construirSolicitud(), valores).subscribe({
      next: (resultado) => {
        this.simulando = false;
        this.simulacionExitosa = true;
        this.simulacionBorradorResultado = `${resultado.resultado} ${resultado.unidad}`.trim();
        this.aviso =
          'Simulación correcta. Revisa el resultado y apruébalo para publicar la fórmula.';
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.simulando = false;
        this.simulacionExitosa = false;
        this.error =
          respuesta.error?.mensaje ??
          'La simulación falló. Revisa los campos, operadores y divisiones por cero.';
        this.cdr.markForCheck();
      },
    });
  }

  solicitarGuardado(): void {
    if (!this.simulacionExitosa) {
      this.error =
        'Primero ejecuta una simulación correcta. Es una regla obligatoria antes de crear o editar una fórmula.';
      return;
    }
    this.confirmacionTexto = '';
    this.confirmacionAbierta = true;
  }

  cancelarConfirmacion(): void {
    this.confirmacionAbierta = false;
  }

  confirmarGuardado(): void {
    if (this.confirmacionTexto.trim().toLocaleUpperCase() !== 'CONFIRMAR') return;
    this.confirmacionAbierta = false;
    this.crear();
  }

  crear(): void {
    this.formulario.markAllAsTouched();
    const variables = this.variables.getRawValue() as VariableFormula[];
    const valor = this.formulario.getRawValue();
    const constantes = valor.constantes as {
      nombre: string;
      etiqueta: string;
      unidad: string;
      valor: number;
    }[];
    const dependencias = valor.dependencias as {
      analisisId: string;
      nombre: string;
      etiqueta: string;
      unidad: string;
    }[];
    const calculosDerivados = valor.calculosDerivados as CalculoDerivadoFormula[];
    if (variables.length === 0 && dependencias.length === 0) {
      this.error = 'Agrega al menos un campo de medición o un resultado de otro análisis.';
      return;
    }
    const nombres = [
      ...variables.map((variable) => variable.nombre),
      ...constantes.map((constante) => constante.nombre),
      ...dependencias.map((dependencia) => dependencia.nombre),
      ...calculosDerivados.map((calculo) => calculo.nombre),
    ].map((nombre) => nombre.trim().toLocaleLowerCase());
    if (new Set(nombres).size !== nombres.length) {
      this.error = 'Cada variable debe tener un nombre único.';
      return;
    }
    if (
      valor.casosPrueba.some((_, indice) =>
        this.nombresEntradaFormulario().some(
          (entrada) => !(this.valoresCasos[indice]?.[entrada.nombre] ?? '').trim(),
        ),
      )
    ) {
      this.error = 'Completa todos los valores de cada caso esperado.';
      return;
    }
    if (!valor.nombre.trim()) {
      this.error = 'Escribe el nombre de la fórmula.';
      return;
    }
    if (this.formulario.invalid || this.guardando) return;
    if (constantes.some((constante) => !Number.isFinite(Number(String(constante.valor).replace(',', '.'))))
      || valor.casosPrueba.some((caso) => !Number.isFinite(Number(String(caso.resultadoEsperado).replace(',', '.')))
        || !Number.isFinite(Number(String(caso.tolerancia).replace(',', '.'))))) {
      this.error = 'Los valores numéricos de constantes y pruebas deben ser válidos. Usa coma o punto decimal.';
      return;
    }
    this.guardando = true;
    this.error = '';
    this.aviso = '';
    let versionCreada: FormulaVersionRespuesta;
    this.api
      .crear(this.construirSolicitud())
      .pipe(
        concatMap((version) => {
          versionCreada = version;
          return this.api.validar(version.id);
        }),
        concatMap(() => this.api.aprobar(versionCreada.id)),
        concatMap(() => this.api.activar(versionCreada.id)),
        map(() => ({ ...versionCreada, estado: 'activa' as const })),
      )
      .subscribe({
        next: (version) => {
          this.guardando = false;
          this.aviso = `Versión V${version.numeroVersion} simulada, aprobada y publicada correctamente.`;
          this.simulacionExitosa = false;
          this.cargarVersiones(valor.analisisId);
        },
        error: (respuesta) => {
          this.guardando = false;
          this.error =
            respuesta.status === 422
              ? 'La expresión o sus variables no son válidas.'
              : respuesta.status === 409
                ? 'Otra sesión creó una versión. Actualiza el listado.'
                : 'No se pudo crear la fórmula.';
          this.cdr.markForCheck();
        },
      });
  }

  private construirSolicitud() {
    const valor = this.formulario.getRawValue();
    const constantes = valor.constantes as {
      nombre: string;
      etiqueta: string;
      unidad: string;
      valor: number;
    }[];
    const dependencias = valor.dependencias as {
      analisisId: string;
      nombre: string;
      etiqueta: string;
      unidad: string;
    }[];
    const calculosDerivados = valor.calculosDerivados as CalculoDerivadoFormula[];
    return {
      analisisId: valor.analisisId,
      nombre: valor.nombre.trim(),
      expresion: valor.expresion.trim(),
      unidadResultado: valor.unidadResultado.trim(),
      escalaResultado: valor.escalaResultado,
      variables: valor.variables.map((variable) => ({
        nombre: variable.nombre.trim(),
        etiqueta: variable.etiqueta.trim(),
        unidad: variable.unidad.trim(),
        tipo: variable.tipo,
      })),
      constantes: constantes.map((constante) => ({
        nombre: constante.nombre.trim(),
        etiqueta: constante.etiqueta.trim(),
        unidad: constante.unidad.trim(),
        valor: Number(String(constante.valor).replace(',', '.')),
      })),
      dependencias: dependencias.map((dependencia) => ({
        analisisId: dependencia.analisisId,
        nombre: dependencia.nombre.trim(),
        etiqueta: dependencia.etiqueta.trim(),
        unidad: dependencia.unidad.trim(),
      })),
      calculosDerivados: calculosDerivados.map((calculo) => ({
        nombre: calculo.nombre.trim(),
        etiqueta: calculo.etiqueta.trim(),
        unidad: calculo.unidad.trim(),
        expresion: calculo.expresion.trim(),
        esResultado: calculo.esResultado ?? false,
      })),
      casosPrueba: valor.casosPrueba.map((caso, indice) => ({
        nombre: caso.nombre.trim(),
        valores: this.valoresCasos[indice] ?? {},
        resultadoEsperado: Number(String(caso.resultadoEsperado).replace(',', '.')),
        tolerancia: Number(String(caso.tolerancia).replace(',', '.')),
      })),
      varianteId: this.varianteSeleccionadaId,
    };
  }

  prepararPrueba(version: FormulaVersionRespuesta): void {
    this.versionPrueba = version;
    this.valoresPrueba = Object.fromEntries(
      [...version.variables, ...version.dependencias].map((variable) => [variable.nombre, '']),
    );
    this.resultadoPrueba = '';
    this.error = '';
  }

  usarComoBase(version: FormulaVersionRespuesta): void {
    this.tipoCreacion = 'formula';
    this.varianteSeleccionadaId = version.varianteId || version.id;
    this.versionBase = version.numeroVersion;
    this.formulario.patchValue({
      analisisId: version.analisisId,
      nombre: version.nombre ?? this.seleccionado?.nombre ?? '',
      expresion: version.expresion,
      unidadResultado: version.unidadResultado,
      escalaResultado: version.escalaResultado,
    });
    this.variables.clear();
    for (const variable of version.variables) this.variables.push(this.crearVariable(variable));
    this.constantes.clear();
    for (const constante of version.constantes)
      this.constantes.push(this.crearConstante(constante));
    this.dependencias.clear();
    for (const dependencia of version.dependencias)
      this.dependencias.push(this.crearDependencia(dependencia));
    this.calculosDerivados.clear();
    for (const calculo of version.calculosDerivados ?? [])
      this.calculosDerivados.push(this.crearCalculoDerivado(calculo));
    this.casosPrueba.clear();
    this.valoresCasos = {};
    for (const [indice, caso] of version.casosPrueba.entries()) {
      this.casosPrueba.push(this.crearCasoPrueba(caso));
      this.valoresCasos[indice] = { ...caso.valores };
    }
    if (this.casosPrueba.length === 0) this.casosPrueba.push(this.crearCasoPrueba());
    this.invalidarSimulacion();
    this.editorAbierto = true;
    this.aviso = `V${version.numeroVersion} cargada. Guarda para crear una versión nueva sin modificar la anterior.`;
    this.error = '';
  }

  actualizarValor(nombre: string, valor: string): void {
    this.valoresPrueba = { ...this.valoresPrueba, [nombre]: valor };
  }

  probar(): void {
    if (!this.versionPrueba || this.procesandoId) return;
    if (Object.values(this.valoresPrueba).some((valor) => !valor.trim())) {
      this.error = 'Ingresa todos los valores de prueba.';
      return;
    }
    const id = this.versionPrueba.id;
    this.procesandoId = id;
    this.error = '';
    this.api.probar(id, this.valoresPrueba).subscribe({
      next: (resultado) => {
        this.procesandoId = undefined;
        this.resultadoPrueba = `${resultado.resultado} ${resultado.unidad}`.trim();
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.procesandoId = undefined;
        this.error =
          respuesta.status === 422
            ? 'No se pudo calcular: revisa variables, división por cero y expresión.'
            : 'No se pudo ejecutar la prueba.';
        this.cdr.markForCheck();
      },
    });
  }

  async activar(version: ResumenVersionFormula): Promise<void> {
    if (version.estado !== 'aprobada' || this.procesandoId) return;
    const publicar = await this.confirmacion.confirmar({
      titulo: 'Publicar fórmula',
      mensaje: `¿Publicar la fórmula V${version.numeroVersion} para cálculos nuevos?`,
      detalle: 'Los análisis nuevos usarán esta versión. Los resultados históricos conservarán la versión con la que fueron calculados.',
      textoConfirmar: 'Publicar fórmula',
    });
    if (!publicar) return;
    this.procesandoId = version.id;
    this.error = '';
    this.api.activar(version.id).subscribe({
      next: () => {
        this.procesandoId = undefined;
        this.aviso = `Fórmula V${version.numeroVersion} activada para cálculos nuevos.`;
        this.cargarVersiones(version.analisisId);
      },
      error: (respuesta) => {
        this.procesandoId = undefined;
        this.error =
          respuesta.status === 409
            ? 'La versión cambió en otra sesión. Actualiza antes de reintentar.'
            : respuesta.status === 422
              ? 'La fórmula no supera la validación del servidor.'
              : 'No se pudo activar la fórmula.';
        this.cdr.markForCheck();
      },
    });
  }

  validar(version: ResumenVersionFormula): void {
    if (version.estado !== 'borrador' || this.procesandoId) return;
    this.procesandoId = version.id;
    this.error = '';
    this.casosValidacion = [];
    this.api.validar(version.id).subscribe({
      next: (resultado) => {
        this.procesandoId = undefined;
        this.casosValidacion = resultado.casos;
        this.aviso = `V${version.numeroVersion} validada: todos los casos esperados coinciden.`;
        this.cargarVersiones(version.analisisId);
      },
      error: (respuesta) => {
        this.procesandoId = undefined;
        this.casosValidacion = respuesta.error?.casos ?? [];
        this.error =
          respuesta.status === 422
            ? 'La fórmula no coincide con todos los resultados esperados.'
            : 'No se pudo validar la fórmula.';
        this.cdr.markForCheck();
      },
    });
  }

  async aprobar(version: ResumenVersionFormula): Promise<void> {
    if (version.estado !== 'validada' || this.procesandoId) return;
    const aprobar = await this.confirmacion.confirmar({
      titulo: 'Aprobar fórmula',
      mensaje: `¿Aprobar la fórmula V${version.numeroVersion}?`,
      detalle: 'Después de aprobarla, la versión podrá publicarse para cálculos nuevos.',
      textoConfirmar: 'Aprobar fórmula',
    });
    if (!aprobar) return;
    this.procesandoId = version.id;
    this.api.aprobar(version.id).subscribe({
      next: () => {
        this.procesandoId = undefined;
        this.aviso = `Fórmula V${version.numeroVersion} aprobada. Ya puede publicarse.`;
        this.cargarVersiones(version.analisisId);
      },
      error: () => {
        this.procesandoId = undefined;
        this.error = 'No se pudo aprobar la fórmula.';
        this.cdr.markForCheck();
      },
    });
  }

  solicitarRetiro(version: ResumenVersionFormula): void {
    if (version.estado !== 'activa' || this.procesandoId) return;
    this.formulaRetiro = version;
    this.error = '';
  }

  cancelarRetiro(): void {
    if (!this.procesandoId) this.formulaRetiro = undefined;
  }

  confirmarRetiro(): void {
    const version = this.formulaRetiro;
    if (!version || version.estado !== 'activa' || this.procesandoId) return;
    this.procesandoId = version.id;
    this.api.retirar(version.id).subscribe({
      next: () => {
        this.procesandoId = undefined;
        this.formulaRetiro = undefined;
        this.aviso = `Fórmula V${version.numeroVersion} retirada. Los resultados históricos no cambian.`;
        this.cargarVersiones(version.analisisId);
      },
      error: () => {
        this.procesandoId = undefined;
        this.error = 'No se pudo retirar la fórmula.';
        this.cdr.markForCheck();
      },
    });
  }

  cargarVersiones(analisisId: string, pagina = 1): void {
    this.peticionHistorial?.unsubscribe();
    if (!analisisId) { this.versiones = []; return; }
    this.cargandoHistorial = true;
    this.peticionHistorial = this.api.historial(analisisId, pagina, this.varianteSeleccionadaId)
      .pipe(timeout(15000), takeUntilDestroyed(this.destroyRef), finalize(() => {
        this.cargandoHistorial = false;
        this.cdr.markForCheck();
      })).subscribe({
        next: (respuesta) => { this.paginaHistorial = respuesta; this.versiones = respuesta.items; },
        error: () => { this.error = 'No se pudieron cargar las versiones.'; },
      });
  }

  private crearVariable(variable?: VariableFormula) {
    return this.fb.nonNullable.group({
      nombre: [
        variable?.nombre ?? '',
        [Validators.required, Validators.pattern(/^[A-Za-z][A-Za-z0-9_]*$/)],
      ],
      etiqueta: [variable?.etiqueta ?? '', [Validators.required, Validators.maxLength(100)]],
      unidad: [variable?.unidad ?? '', [Validators.required, Validators.maxLength(50)]],
      tipo: [variable?.tipo ?? ('decimal' as const), Validators.required],
    });
  }

  private crearCalculoDerivado(calculo?: CalculoDerivadoFormula) {
    return this.fb.nonNullable.group({
      nombre: [calculo?.nombre ?? '', [Validators.required, Validators.pattern(/^[A-Za-z][A-Za-z0-9_]*$/)]],
      etiqueta: [calculo?.etiqueta ?? '', [Validators.required, Validators.maxLength(100)]],
      unidad: [calculo?.unidad ?? '', Validators.maxLength(50)],
      expresion: [calculo?.expresion ?? '', [Validators.required, Validators.maxLength(2000)]],
      esResultado: [calculo?.esResultado ?? false],
    });
  }

  private crearConstante(constante?: {
    nombre: string;
    etiqueta: string;
    unidad: string;
    valor: number;
  }) {
    return this.fb.nonNullable.group({
      nombre: [
        constante?.nombre ?? '',
        [Validators.required, Validators.pattern(/^[A-Za-z][A-Za-z0-9_]*$/)],
      ],
      etiqueta: [constante?.etiqueta ?? '', [Validators.required, Validators.maxLength(100)]],
      unidad: [constante?.unidad ?? '', Validators.maxLength(50)],
      valor: [constante?.valor ?? 0, [Validators.required, Validators.pattern(/^-?(?:\d+(?:\.\d*)?|\.\d+)$/)]],
    });
  }

  private crearDependencia(dependencia?: {
    analisisId: string;
    nombre: string;
    etiqueta: string;
    unidad: string;
  }) {
    return this.fb.nonNullable.group({
      analisisId: [dependencia?.analisisId ?? '', Validators.required],
      nombre: [
        dependencia?.nombre ?? '',
        [Validators.required, Validators.pattern(/^[A-Za-z][A-Za-z0-9_]*$/)],
      ],
      etiqueta: [dependencia?.etiqueta ?? '', [Validators.required, Validators.maxLength(100)]],
      unidad: [dependencia?.unidad ?? '', Validators.maxLength(50)],
    });
  }

  private crearCasoPrueba(caso?: {
    nombre: string;
    resultadoEsperado: number | string;
    tolerancia: number | string;
  }) {
    return this.fb.nonNullable.group({
      nombre: [caso?.nombre ?? 'Caso nominal', [Validators.required, Validators.maxLength(150)]],
      resultadoEsperado: [Number(caso?.resultadoEsperado ?? 0), [Validators.required, Validators.pattern(/^-?(?:\d+(?:\.\d*)?|\.\d+)$/)]],
      tolerancia: [Number(caso?.tolerancia ?? 0), [Validators.required, Validators.min(0), Validators.pattern(/^(?:\d+(?:\.\d*)?|\.\d+)$/)]],
    });
  }
}
