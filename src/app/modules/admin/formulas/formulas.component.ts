import { NumeroLaboratorioPipe } from '../../../shared/numero-laboratorio.pipe';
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
import { concatMap, finalize, forkJoin, map, Subscription, timeout } from 'rxjs';
import {
  FormulaVersionRespuesta,
  FormulasService,
  CalculoDerivadoFormula,
  TipoConfiguracionFormula,
  VariableFormula,
  AnalisisCatalogoFormula, PaginaFormula, ResumenVarianteFormula, ResumenVersionFormula, UsosVarianteFormula,
} from '../../../core/services/formulas.service';
import { ConfirmacionDobleComponent } from '../../../shared/components/confirmacion-doble/confirmacion-doble.component';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';

type AnalisisFormula = AnalisisCatalogoFormula;

type PestanaFormula = 'crear' | 'editar';

@Component({
  selector: 'app-formulas',
  standalone: true,
  imports: [NumeroLaboratorioPipe, CommonModule, FormsModule, ReactiveFormsModule, ConfirmacionDobleComponent],
  templateUrl: './formulas.component.html',
  styleUrl: './formulas.component.css',
})
export class FormulasComponent {
  usosVariante?: UsosVarianteFormula;
  varianteDeUsos?: string;
  cargandoUsos = false;
  errorUsos = '';
  private peticionUsos?: Subscription;

  verUsos(varianteId: string, pagina = 1): void {
    this.peticionUsos?.unsubscribe();
    if (this.varianteDeUsos !== varianteId) this.usosVariante = undefined;
    this.varianteDeUsos = varianteId;
    this.cargandoUsos = true;
    this.errorUsos = '';
    this.peticionUsos = this.api.usosVariante(varianteId, pagina)
      .pipe(timeout(15000), takeUntilDestroyed(this.destroyRef), finalize(() => {
        this.cargandoUsos = false;
        this.cdr.markForCheck();
      })).subscribe({
        next: usos => { this.usosVariante = usos; },
        error: () => { this.errorUsos = 'No se pudieron consultar los informes vinculados a esta variante.'; },
      });
  }

  cerrarUsos(): void {
    this.peticionUsos?.unsubscribe();
    this.varianteDeUsos = undefined;
    this.usosVariante = undefined;
    this.errorUsos = '';
  }
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly api = inject(FormulasService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly editoresConCursor = new WeakSet<HTMLTextAreaElement>();

  readonly formulario = this.fb.nonNullable.group({
    analisisId: ['', Validators.required],
    nombre: ['', [Validators.required, Validators.maxLength(200)]],
    metodoNorma: ['', [Validators.required, Validators.maxLength(500)]],
    limiteCuantificacion: ['', Validators.maxLength(200)],
    soloCotizacion: [false],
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
  simulacionExitosa = false;
  simulacionBorradorResultado = '';
  comparaciones: { resultado: string; unidad: string; esperado: number; diferencia: number }[] = [];
  diferenciaConfirmada = false;
  private firmaSimulacion = '';
  simulando = false;
  soloLectura = false;
  pasoEditor = 1;
  errorExpresionFinal = '';
  erroresCalculosDerivados: Record<number, string> = {};
  readonly pasosEditor = [
    { numero: 1, titulo: 'Resultado', detalle: 'Nombre y método' },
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
    this.tipoCreacion = item.codigo === 'TN' ? 'resultadoDirecto' : tipo;
    this.errorVersionBase = '';
    this.formulario.controls.analisisId.setValue(item.id);
    this.formulario.controls.nombre.setValue(item.nombre ?? '');
    this.tipoSelectorAbierto = false;
    this.editorAbierto = true;
    this.seleccionarAnalisis();
    if (this.tipoCreacion === 'resultadoDirecto') {
      this.formulario.controls.unidadResultado.setValue(item.codigo === 'TN' ? '' : item.unidad ?? '');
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

  numeroVarianteSeleccionada = 0;
  versionCargada?: FormulaVersionRespuesta;
  get cantidadVersionesVariante(): number {
    return Math.max(this.variantesVisibles.find(v => v.id === this.varianteSeleccionadaId)?.cantidad ?? 0,
      this.versiones.filter(v => v.varianteId === this.varianteSeleccionadaId).length, this.versionBase ?? 0);
  }

  seleccionDatosVersionAbierta = false;
  datosVersionPrecargados = false;

  get numeroNuevaVersion(): number {
    const resumen = this.variantesVisibles.find(v => v.id === this.varianteSeleccionadaId);
    return Math.max(this.versionBase ?? 0, resumen?.actual.numeroVersion ?? 0,
      ...this.versiones.filter(v => v.varianteId === this.varianteSeleccionadaId).map(v => v.numeroVersion)) + 1;
  }

  get tituloContextoEditor(): string {
    if (this.soloLectura) return `LECTURA · VARIANTE ${this.numeroVarianteSeleccionada} · VERSIÓN ${this.versionBase}`;
    if (this.versionBase) return `VARIANTE ${this.numeroVarianteSeleccionada} · NUEVA VERSIÓN ${this.numeroNuevaVersion}`;
    if (this.tipoCreacion === 'resultadoDirecto') return 'NUEVO RESULTADO DIRECTO';
    return this.tipoCreacion === 'valorConstante' ? 'CONSTANTE HISTÓRICA · SOLO LECTURA' : 'NUEVA FÓRMULA';
  }

  crearNuevaVersion(): void {
    if (!this.versionCargada || !this.soloLectura || this.tipoCreacion === 'valorConstante') return;
    this.seleccionDatosVersionAbierta = true;
  }

  cancelarDatosVersion(): void { this.seleccionDatosVersionAbierta = false; }

  iniciarNuevaVersion(cargarDatos: boolean): void {
    if (!this.seleccionDatosVersionAbierta || !this.versionCargada) return;
    const origen = this.versionCargada;
    this.seleccionDatosVersionAbierta = false;
    this.aplicarVersionBase(origen, false);
    this.datosVersionPrecargados = cargarDatos;
    if (!cargarDatos) {
      this.formulario.patchValue({nombre:'', metodoNorma:'', limiteCuantificacion:'', expresion:'',
        unidadResultado:'', escalaResultado:4});
      this.variables.clear();
      if (this.tipoCreacion === 'formula') this.variables.push(this.crearVariable());
      this.constantes.clear(); this.dependencias.clear(); this.calculosDerivados.clear();
      this.casosPrueba.clear(); this.casosPrueba.push(this.crearCasoPrueba());
      this.valoresCasos = {};
      this.errorExpresionFinal = '';
      this.erroresCalculosDerivados = {};
    }
    this.invalidarSimulacion();
    this.pasoEditor = 1;
    this.aviso = `Se creará la versión ${this.numeroNuevaVersion} de la variante ${this.numeroVarianteSeleccionada}. `
      + (cargarDatos ? `Se cargaron los datos de la versión ${origen.numeroVersion}.` : 'Completa los pasos desde el inicio.');
    this.enfocarPasoActual(true);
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

  private aplicarVersionBase(version: FormulaVersionRespuesta, lectura = true): void {
    this.seleccionDatosVersionAbierta = false;
    this.datosVersionPrecargados = false;
    this.versionCargada = version;
    this.numeroVarianteSeleccionada = version.numeroVariante ?? this.variantesVisibles.findIndex(v => v.id === this.varianteSeleccionadaId) + 1;
    this.soloLectura = false;
    this.formulario.enable();
    this.formulario.patchValue({metodoNorma:version.metodoNorma ?? '',limiteCuantificacion:version.limiteCuantificacion ?? '',soloCotizacion:version.soloCotizacion ?? false});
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
    this.soloLectura = lectura;
    if (lectura) this.formulario.disable();
    this.pasoEditor = 1;
    this.aviso = lectura ? `Estás viendo la variante ${this.numeroVarianteSeleccionada}, versión V${version.numeroVersion}, en modo lectura. Existen ${this.cantidadVersionesVariante} versión(es). Para modificarla pulsa Crear nueva versión.` : this.aviso;
    this.enfocarPasoActual(true);
  }

  cerrarEditor(): void {
    this.cancelarDatosVersion();
    this.datosVersionPrecargados = false;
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
    this.seleccionDatosVersionAbierta = false;
    this.datosVersionPrecargados = false;
    this.versionCargada = undefined;
    this.soloLectura = false;
    this.formulario.enable();
    const id = this.formulario.controls.analisisId.value;
    const seleccionado = this.analisisSeleccionado();
    this.versionBase = undefined;
    this.formulario.patchValue({
      nombre: seleccionado?.nombre ?? '',
      metodoNorma: seleccionado?.codigo === 'TN' ? 'Cálculo según Norma INEN 1334-2' : '',
      limiteCuantificacion: '',
      soloCotizacion: seleccionado?.codigo === 'TN',
      expresion: '',
      unidadResultado: seleccionado?.codigo === 'TN' ? '' : seleccionado?.unidad ?? '',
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
    if (this.soloLectura) return;
    const analisisId = this.formulario.controls.analisisId.value;
    const nombre = this.formulario.controls.nombre.value.trim();
    const unidad = this.formulario.controls.unidadResultado.value.trim();
    const metodo = this.formulario.controls.metodoNorma.value.trim();
    if (!metodo) {this.error='Ingresa el método obligatorio de esta fórmula.';return;}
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
    if (!unidad && !this.formulario.controls.soloCotizacion.value) {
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
      metodoNorma: metodo,
      limiteCuantificacion: this.formulario.controls.limiteCuantificacion.value.trim() || null,
       soloCotizacion: this.analisisSeleccionado()?.codigo === 'TN' || this.formulario.controls.soloCotizacion.value,
      tipoConfiguracion: 'resultadoDirecto',
      expresion: '',
      unidadResultado: unidad,
      escalaResultado: 12,
      variables: this.versionBase && this.versionCargada?.analisisId === analisisId
        && this.versionCargada.tipoConfiguracion === 'resultadoDirecto' ? this.versionCargada.variables : [],
      constantes: [],
      dependencias: [],
      calculosDerivados: [],
      casosPrueba: [],
      varianteId: this.varianteSeleccionadaId,
      mantenerVariante: !!this.versionBase,
      numeroVersionEsperado: this.versionBase ? this.numeroNuevaVersion : undefined,
    }).subscribe({
      next: (version) => {
        this.guardando = false;
        this.aviso = this.formulario.controls.soloCotizacion.value || this.analisisSeleccionado()?.codigo === 'TN'
          ? `Servicio comercial V${version.numeroVersion} guardado. Solo aparece en cotización; no genera OT ni resultado.`
          : `Resultado directo V${version.numeroVersion} guardado. En cada orden el analista ingresará su propio valor.`;
        this.editorAbierto = false;
        this.cargarVersiones(analisisId);
        this.cdr.markForCheck();
      },
      error: (respuesta) => {
        this.guardando = false;
        this.error = respuesta.error?.errors?.varianteId?.[0]
          ?? respuesta.error?.errors?.unidadResultado?.[0]
          ?? respuesta.error?.errors?.resultadoDirecto?.[0]
          ?? 'No se pudo guardar la configuración de resultado directo.';
        this.cdr.markForCheck();
      },
    });
  }

  irAlPaso(numero: number): void {
    if (numero < 1 || numero > 5 || (!this.soloLectura && !this.datosVersionPrecargados && numero > this.pasoEditor)) return;
    this.pasoEditor = numero;
    this.error = '';
    this.enfocarPasoActual();
  }

  continuarPaso(): void {
    this.error = '';
    if (this.soloLectura) { this.pasoEditor = Math.min(5, this.pasoEditor + 1); this.enfocarPasoActual(); return; }
    if (
      this.pasoEditor === 1 &&
      (this.formulario.controls.nombre.invalid || this.formulario.controls.metodoNorma.invalid)
    ) {
      this.error = 'Completa el nombre y el método de la fórmula para continuar.';
      return;
    }
    if (this.pasoEditor === 2 && this.variables.invalid) {
      this.variables.markAllAsTouched();
      this.error = 'Completa el nombre de todos los campos.';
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
    const numero = Math.max(0, ...this.dependencias.getRawValue().map(d => Number(String(d.nombre).match(/\d+$/)?.[0] ?? 0))) + 1;
    this.dependencias.push(this.crearDependencia({analisisId: this.formulario.controls.analisisId.value, nombre: 'otraFormula' + numero, etiqueta: 'Valor de otra fórmula N' + numero, unidad: ''}));
    this.invalidarSimulacion();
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
    this.comparaciones = [];
    this.diferenciaConfirmada = false;
    this.firmaSimulacion = '';
  }

  nombrarCampo(control: AbstractControl, prefijo: string, indice: number): void {
    if (!control.get('nombre')?.value) control.patchValue({ nombre: prefijo + Date.now() + '_' + indice });
    if (prefijo === 'campo' && !control.get('unidad')?.value) control.patchValue({ unidad: 'N/A' });
    this.invalidarSimulacion();
  }

  private etiquetasEditor(): Map<string,string> {
    return new Map([...this.variables.getRawValue(), ...this.constantes.getRawValue(),
      ...this.dependencias.getRawValue(), ...this.calculosDerivados.getRawValue()]
      .map(v => [v.nombre, v.etiqueta || v.nombre]));
  }

  expresionEditor(valor: string): string {
    const etiquetas = this.etiquetasEditor();
    return (valor ?? '').replace(/[A-Za-z_][A-Za-z0-9_]*|\d+(?:\.\d*)?/g,
      token => etiquetas.get(token) ?? token.replace('.', ','));
  }

  private posicionCanonica(valor: string, posicion: number): number {
    const etiquetas = this.etiquetasEditor();
    let visible = 0, anterior = 0;
    for (const match of valor.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
      const inicio = match.index!;
      visible += inicio - anterior;
      if (posicion <= visible) return anterior + posicion - (visible - (inicio - anterior));
      const etiqueta = etiquetas.get(match[0]) ?? match[0];
      if (posicion < visible + etiqueta.length) return posicion - visible > etiqueta.length / 2 ? inicio + match[0].length : inicio;
      visible += etiqueta.length;
      anterior = inicio + match[0].length;
    }
    return Math.min(valor.length, anterior + posicion - visible);
  }

  private posicionVisible(valor: string, posicion: number): number {
    return this.expresionEditor(valor.slice(0, posicion)).length;
  }

  editarNumero(evento: Event, calculo?: AbstractControl): void {
    const entrada = evento as InputEvent;
    const editor = entrada.target as HTMLTextAreaElement;
    const control = calculo?.get('expresion') ?? this.formulario.controls.expresion;
    entrada.preventDefault();
    if (!control) return;
    const texto = String(control.value ?? '');
    const inicio = this.posicionCanonica(texto, editor.selectionStart), fin = this.posicionCanonica(texto, editor.selectionEnd);
    const dentroNombre = [...texto.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)].some(m => inicio > m.index! && inicio <= m.index! + m[0].length);
    if (dentroNombre) return;
    if (entrada.inputType === 'insertText' && /^[0-9.,]+$/.test(entrada.data ?? '')) {
      if (/[A-Za-z_]/.test(texto[inicio - 1] ?? '') || /[A-Za-z_]/.test(texto[fin] ?? '')) return;
      this.insertarTokenEnCursor(control, entrada.data!.replace(',', '.'), editor);
    } else if (entrada.inputType.startsWith('delete')) {
      const desde = inicio === fin && entrada.inputType === 'deleteContentBackward' ? inicio - 1 : inicio;
      const hasta = inicio === fin && entrada.inputType === 'deleteContentForward' ? fin + 1 : fin;
      if (desde >= 0 && /^[0-9.,]+$/.test(texto.slice(desde, hasta))) {
        control.setValue(texto.slice(0, desde) + texto.slice(hasta));
        queueMicrotask(() => { const posicion = this.posicionVisible(String(control.value), desde); editor.setSelectionRange(posicion, posicion); });
      }
    }
    this.invalidarSimulacion();
  }

  cargarLectura(id: string): void {
    this.api.obtenerVersion(id).subscribe({ next: version => {
      this.aplicarVersionBase(version);
      this.cdr.markForCheck();
    }, error: () => { this.error = 'No se pudo cargar esta versión.'; this.cdr.markForCheck(); } });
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
    if (this.soloLectura) return;
    const actual = String(control.value ?? '');
    const cursorActivo = !!editor && this.editoresConCursor.has(editor);
    let inicio = cursorActivo ? this.posicionCanonica(actual, editor.selectionStart) : actual.length;
    let fin = cursorActivo ? this.posicionCanonica(actual, editor.selectionEnd) : inicio;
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
        const posicion = this.posicionVisible(nuevoValor, nuevaPosicion);
        editor.setSelectionRange(posicion, posicion);
        this.registrarCursor(editor);
      });
    }
  }

  validarPasoCalculo(): boolean {
    if (this.formulario.controls.unidadResultado.invalid || this.formulario.controls.escalaResultado.invalid) {
      this.error = 'Completa la unidad de medición y los decimales del resultado final.'; return false;
    }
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

  etiquetaSimulacion(nombre: string, etiqueta: string, indice: number): string {
    const dependencia = this.dependencias.getRawValue().find(d => d.nombre === nombre);
    if (!dependencia) return etiqueta;
    const numero = this.dependencias.getRawValue().findIndex(d => d.nombre === nombre) + 1;
    return `${etiqueta} (Nombre Fórmula: Fórmula ${numero} / Resultado: ${this.valoresCasos[indice]?.[nombre] ?? ''})`;
  }

  expresionLegible(expresion: string | null | undefined): string {
    const etiquetas = new Map<string, string>();
    this.variables.getRawValue().forEach((item) => etiquetas.set(item.nombre, (item.etiqueta || item.nombre) + ' (valor que ingresa analista)'));
    this.constantes.getRawValue().forEach((item) => etiquetas.set(item.nombre, (item.etiqueta || item.nombre) + ' (' + String(item.valor).replace('.', ',') + ')'));
    this.dependencias.getRawValue().forEach((item) => etiquetas.set(item.nombre, (item.etiqueta || item.nombre) + ' (Nombre Fórmula: / Resultado: )'));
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
    return [...entradas, ...this.constantes.getRawValue().map(x => ({nombre:x.nombre, etiqueta:x.etiqueta})), ...anteriores];
  }

  calculosParaExpresion(): { nombre: string; etiqueta: string }[] {
    return [...this.nombresEntradaFormulario().filter(x => x.tipo !== 'texto'),
      ...this.constantes.getRawValue(), ...this.calculosDerivados.getRawValue()]
      .filter(x => x.nombre).map(x => ({nombre:x.nombre, etiqueta:x.etiqueta || x.nombre}));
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
    let inicio = cursorActivo ? this.posicionCanonica(actual, editor.selectionStart) : actual.length;
    const fin = cursorActivo ? this.posicionCanonica(actual, editor.selectionEnd) : inicio;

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
        const posicion = this.posicionVisible(String(control.value), inicio);
        editor.setSelectionRange(posicion, posicion);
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
    const esquemaTabla = ['numeroCaja1', 'numeroCaja2', 'pesoCaja1', 'pesoCaja2',
      'pesoMuestra1', 'pesoMuestra2', 'pesoCajaResiduo1', 'pesoCajaResiduo2'];
    const entradas = this.nombresEntradaFormulario();
    return !!seleccion
      && (seleccion.codigo.toLocaleLowerCase() === 'hum' || seleccion.nombre.toLocaleLowerCase().includes('humedad'))
      && entradas.length === esquemaTabla.length
      && esquemaTabla.every(nombre => entradas.some(entrada => entrada.nombre === nombre));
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
    if (this.formulario.invalid || this.casosPrueba.controls.some((_, i) =>
      entradas.some(entrada => !(this.valoresCasos[i]?.[entrada.nombre] ?? '').trim()))) {
      this.error = 'Completa la fórmula, el resultado esperado y los valores de todos los casos.';
      return;
    }
    this.simulando = true;
    this.simulacionExitosa = false;
    this.firmaSimulacion = '';
    this.error = '';
    this.comparaciones = [];
    this.diferenciaConfirmada = false;
    const solicitud = this.construirSolicitud();
    const firma = JSON.stringify(solicitud);
    forkJoin(this.casosPrueba.controls.map((_, i) => this.api.simular(solicitud, this.valoresCasos[i] ?? {}, solicitud.casosPrueba[i].resultadoEsperado))).subscribe({
      next: resultados => {
        this.simulando = false;
        if (firma !== JSON.stringify(this.construirSolicitud())) {
          this.invalidarSimulacion();
          this.error = 'Los datos cambiaron durante la simulación. Inicia la simulación otra vez.';
          this.cdr.markForCheck();
          return;
        }
        this.firmaSimulacion = firma;
        this.simulacionExitosa = true;
        this.comparaciones = resultados.map((r, i) => ({ resultado: r.resultado, unidad: r.unidad,
          esperado: solicitud.casosPrueba[i].resultadoEsperado,
          diferencia: r.diferencia != null ? Number(r.diferencia) : Math.abs(Number(r.resultado) - solicitud.casosPrueba[i].resultadoEsperado) }));
        this.simulacionBorradorResultado = resultados.map(r => `${r.resultado} ${r.unidad}`.trim()).join('; ');
        this.aviso = this.comparaciones.some(c => c.diferencia !== 0)
          ? 'La simulación terminó con diferencias. Revisa cada comparación antes de confirmar.'
          : 'Correcto: todos los resultados coinciden con los esperados.';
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
    if (this.soloLectura) return;
    if (!this.simulacionExitosa || this.firmaSimulacion !== JSON.stringify(this.construirSolicitud())) {
      this.error =
        'Primero ejecuta una simulación correcta. Es una regla obligatoria antes de crear o editar una fórmula.';
      return;
    }
    this.confirmacionAbierta = true;
  }

  cancelarConfirmacion(): void {
    this.confirmacionAbierta = false;
  }

  confirmarGuardado(): void {
    if (this.soloLectura || !this.confirmacionAbierta) return;
    if (!this.simulacionExitosa || this.firmaSimulacion !== JSON.stringify(this.construirSolicitud())) {
      this.cancelarConfirmacion();
      this.invalidarSimulacion();
      this.error = 'Los datos cambiaron. Inicia la simulación otra vez antes de crear.';
      return;
    }
    this.confirmacionAbierta = false;
    this.diferenciaConfirmada = true;
    this.crear();
  }

  crear(): void {
    if (this.soloLectura) return;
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
          this.varianteSeleccionadaId = version.varianteId; this.cargarVersiones(valor.analisisId); this.cargarLectura(version.id);
        },
        error: (respuesta) => {
          this.guardando = false;
          this.error = respuesta.error?.errors?.varianteId?.[0] ?? (
            respuesta.status === 422
              ? 'La expresión o sus variables no son válidas.'
              : respuesta.status === 409
                ? 'Otra sesión creó una versión. Actualiza el listado.'
                : 'No se pudo crear la fórmula.');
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
      metodoNorma: valor.metodoNorma.trim(),
      limiteCuantificacion: valor.limiteCuantificacion.trim() || null,
      soloCotizacion: false,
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
        tolerancia: 0,
        aceptarDiferencia: this.diferenciaConfirmada,
      })),
      varianteId: this.varianteSeleccionadaId,
      mantenerVariante: !!this.versionBase,
      numeroVersionEsperado: this.versionBase ? this.numeroNuevaVersion : undefined,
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
    this.soloLectura = false;
    this.formulario.enable();
    this.tipoCreacion = 'formula';
    this.varianteSeleccionadaId = version.varianteId || version.id;
    this.versionBase = version.numeroVersion;
    this.formulario.patchValue({
      analisisId: version.analisisId,
      nombre: version.nombre ?? this.seleccionado?.nombre ?? '',
      metodoNorma: version.metodoNorma ?? '',
      limiteCuantificacion: version.limiteCuantificacion ?? '',
      soloCotizacion: version.soloCotizacion ?? false,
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
    if (version.estado === 'activa' || this.procesandoId) return;
    const publicar = await this.confirmacion.confirmar({
      titulo: 'Usar esta versión',
      mensaje: `¿Publicar la fórmula V${version.numeroVersion} para cálculos nuevos?`,
      detalle: 'Los análisis nuevos usarán esta versión. Los resultados históricos conservarán la versión con la que fueron calculados.',
      textoConfirmar: 'Usar esta versión',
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
      unidad: [variable?.unidad ?? 'N/A', Validators.maxLength(50)],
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
      resultadoEsperado: [caso ? Number(caso.resultadoEsperado) : '', [Validators.required, Validators.pattern(/^-?(?:\d+(?:\.\d*)?|\.\d+)$/)]],
      tolerancia: [0],
    });
  }
}
