import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { FormulaVersionRespuesta, FormulasService, UsosVarianteFormula } from '../../../core/services/formulas.service';
import { FormulasComponent } from './formulas.component';
import { FORMULAS_CARGADAS } from './fixtures/formulas-cargadas.fixture';

describe('FormulasComponent', () => {
  let api: jasmine.SpyObj<FormulasService>;
  let http: HttpTestingController;
  const version: FormulaVersionRespuesta = {
    id: 'formula-1', analisisId: 'analisis-1', varianteId: 'variante-1', numeroVersion: 1,
    expresion: 'masa / volumen', unidadResultado: 'g/mL', escalaResultado: 4,
    metodoNorma: 'Método sintético de prueba',
    estado: 'borrador', tipoConfiguracion: 'formula',
    variables: [
      { nombre: 'masa', etiqueta: 'Masa', unidad: 'g', tipo: 'decimal' },
      { nombre: 'volumen', etiqueta: 'Volumen', unidad: 'mL', tipo: 'decimal' },
    ],
    constantes: [],
    calculosDerivados: [],
    dependencias: [],
    casosPrueba: [],
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<FormulasService>('FormulasService', [
      'buscarCatalogo', 'historial', 'variantes', 'obtenerVersion', 'crear', 'simular', 'probar', 'validar', 'aprobar', 'activar', 'retirar', 'usosVariante',
    ]);
    api.buscarCatalogo.and.returnValue(of({ items: [], pagina: 1, haySiguiente: false }));
    api.historial.and.returnValue(of({ items: [version], pagina: 1, haySiguiente: false }));
    api.obtenerVersion.and.returnValue(of(version));
    TestBed.configureTestingModule({
      imports: [FormulasComponent],
      providers: [
        provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(),
        { provide: FormulasService, useValue: api },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('abre la versión en lectura y solo habilita campos al crear otra versión', () => {
    const fixture = TestBed.createComponent(FormulasComponent);
    const componente = fixture.componentInstance;
    api.obtenerVersion.and.returnValue(of({...version, numeroVariante:3}));
    componente.editorAbierto = true;
    componente.cargarBase(version.id);
    fixture.detectChanges();
    expect(componente.soloLectura).toBeTrue();
    expect(componente.formulario.disabled).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Variante 3');
    expect(fixture.nativeElement.textContent).toContain('Crear nueva versión');
    expect(fixture.nativeElement.textContent).not.toContain('Ver órdenes e informes que utilizan esta variante');
    componente.irAlPaso(4);
    expect(componente.pasoEditor).toBe(4);
    componente.crearNuevaVersion();
    expect(componente.soloLectura).toBeTrue();
    expect(componente.seleccionDatosVersionAbierta).toBeTrue();
    componente.iniciarNuevaVersion(true);
    expect(componente.soloLectura).toBeFalse();
    expect(componente.formulario.enabled).toBeTrue();
    expect(componente.versionBase).toBe(1);
  });

  it('permite reproducir en lectura y compara todos los casos sin habilitar entradas', () => {
    const f = TestBed.createComponent(FormulasComponent);
    const c = f.componentInstance;
    api.obtenerVersion.and.returnValue(of({ ...version, nombre: 'Fórmula sintética',
      casosPrueba: [
        { nombre:'Primero', valores:{masa:'5', volumen:'2'}, resultadoEsperado:2.5, tolerancia:0 },
        { nombre:'Segundo', valores:{masa:'6', volumen:'2'}, resultadoEsperado:4, tolerancia:0 },
      ] }));
    api.simular.and.callFake((_, valores) => of({ resultado:valores['masa'] === '5' ? '2.5' : '3', unidad:'g/mL', escala:4 }));
    c.editorAbierto = true;
    c.cargarBase(version.id);
    c.irAlPaso(5);
    f.detectChanges();
    const boton = [...f.nativeElement.querySelectorAll('button')].find((b:any) => b.textContent.includes('Iniciar simulación')) as HTMLButtonElement;
    expect(boton.disabled).toBeFalse();
    expect(f.nativeElement.textContent).not.toContain('Nombre del caso');
    expect(f.nativeElement.textContent).not.toContain('Tolerancia');
    boton.click();
    f.detectChanges();
    expect(api.simular).toHaveBeenCalledTimes(2);
    expect(c.comparaciones.map(x => x.diferencia)).toEqual([0,1]);
    expect(c.formulario.disabled).toBeTrue();
    expect(c.soloLectura).toBeTrue();
    c.confirmarGuardado();
    expect(api.crear).not.toHaveBeenCalled();
  });

  it('descarta la simulación si cambian sus datos antes de responder el servidor', () => {
    const c = TestBed.createComponent(FormulasComponent).componentInstance;
    api.obtenerVersion.and.returnValue(of({...version, nombre:'Fórmula sintética', casosPrueba:[
      {nombre:'Prueba', valores:{masa:'5', volumen:'2'}, resultadoEsperado:2.5,tolerancia:0}]}));
    c.cargarBase(version.id);
    c.crearNuevaVersion();
    c.iniciarNuevaVersion(true);
    const respuesta = new Subject<{resultado:string;unidad:string;escala:number}>();
    api.simular.and.returnValue(respuesta);
    c.simularBorrador();
    c.actualizarValorCaso(0,'masa','8');
    respuesta.next({resultado:'2.5',unidad:'g/mL',escala:4});respuesta.complete();
    expect(c.simulacionExitosa).toBeFalse();
    expect(c.error).toContain('cambiaron');
    c.solicitarGuardado();
    expect(c.confirmacionAbierta).toBeFalse();
  });

  for (const guardada of FORMULAS_CARGADAS) {
    it(`carga todas las entradas y simula en lectura ${guardada.codigo} variante ${guardada.version.numeroVariante} V${guardada.version.numeroVersion}`, () => {
      const f = TestBed.createComponent(FormulasComponent);
      const c = f.componentInstance;
      const v = guardada.version;
      spyOn(c, 'analisisSeleccionado').and.returnValue({id:v.analisisId,codigo:guardada.codigo,
        nombre:guardada.codigo,unidad:v.unidadResultado,tieneFormula:true});
      api.obtenerVersion.and.returnValue(of(v));
      api.simular.and.returnValue(of(guardada.simulacion));
      c.cargarBase(v.id);
      c.irAlPaso(5);
      f.detectChanges();
      expect(c.soloLectura).toBeTrue();
      expect(f.nativeElement.textContent).not.toContain('Nombre del caso');
      expect(f.nativeElement.textContent).not.toContain('Tolerancia');
      const casos = [...f.nativeElement.querySelectorAll('.caso-prueba')] as HTMLElement[];
      expect(casos.length).toBe(v.casosPrueba.length);
      for (const [i, caso] of v.casosPrueba.entries()) {
        const expected = casos[i].querySelector('[formcontrolname="resultadoEsperado"]') as HTMLInputElement;
        expect(Number(expected.value)).toBe(Number(caso.resultadoEsperado));
        const entradas = [...casos[i].querySelectorAll('.prueba-grid input')] as HTMLInputElement[];
        expect(entradas.length).toBe(v.variables.length+v.dependencias.length);
        for (const [j, entrada] of c.nombresEntradaFormulario().entries()) {
          expect(entradas[j].value).withContext(entrada.etiqueta).toBe(caso.valores[entrada.nombre]);
          expect(entradas[j].matches(':disabled')).toBeTrue();
          expect(casos[i].textContent).toContain(entrada.etiqueta);
        }
      }
      const boton = [...f.nativeElement.querySelectorAll('button')].find((b:any) => b.textContent.includes('Iniciar simulación')) as HTMLButtonElement;
      expect(boton.matches(':disabled')).toBeFalse();
      boton.click();f.detectChanges();
      expect(api.simular).toHaveBeenCalledTimes(v.casosPrueba.length);
      const request = api.simular.calls.mostRecent().args;
      expect(request[1]).toEqual(v.casosPrueba.at(-1)!.valores);
      expect(c.comparaciones[0].resultado).toBe(guardada.simulacion.resultado);
      expect(c.soloLectura).toBeTrue();
      expect(c.formulario.disabled).toBeTrue();
      expect(api.crear).not.toHaveBeenCalled();
      const original=c.formulario.getRawValue();const valoresGuardados=structuredClone(c.valoresCasos);
      c.crearNuevaVersion();c.iniciarNuevaVersion(true);
      expect(c.formulario.getRawValue()).toEqual(original);expect(c.valoresCasos).toEqual(valoresGuardados);
      expect(c.varianteSeleccionadaId).toBe(v.varianteId);expect(c.numeroNuevaVersion).toBe(v.numeroVersion+1);
      expect(c.simulacionExitosa).toBeFalse();
      c.irAlPaso(5);expect(c.pasoEditor).toBe(5);
    });
  }

  it('pregunta antes de editar y al cancelar conserva intacta la versión en lectura', () => {
    const f=TestBed.createComponent(FormulasComponent);const c=f.componentInstance;
    api.obtenerVersion.and.returnValue(of({...version,numeroVariante:1}));
    c.cargarBase(version.id);const antes=c.formulario.getRawValue();
    c.crearNuevaVersion();f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Crear versión 2 de la variante 1');
    expect(f.nativeElement.textContent).toContain('(versión 1)');
    expect(c.soloLectura).toBeTrue();expect(c.formulario.disabled).toBeTrue();
    c.cancelarDatosVersion();expect(c.formulario.getRawValue()).toEqual(antes);
    expect(c.soloLectura).toBeTrue();expect(api.crear).not.toHaveBeenCalled();
  });

  it('copia los cinco pasos y permite revisarlos conservando la variante y el siguiente número', () => {
    const f=TestBed.createComponent(FormulasComponent);const c=f.componentInstance;
    const saved={...FORMULAS_CARGADAS.find(x=>x.codigo==='Hum')!.version,numeroVariante:1};
    api.obtenerVersion.and.returnValue(of(saved));
    c.cargarBase(saved.id);const antes=c.formulario.getRawValue();const valores=structuredClone(c.valoresCasos);
    c.crearNuevaVersion();c.iniciarNuevaVersion(true);f.detectChanges();
    expect(c.formulario.getRawValue()).toEqual(antes);expect(c.valoresCasos).toEqual(valores);
    expect(c.numeroVarianteSeleccionada).toBe(1);expect(c.numeroNuevaVersion).toBe(2);
    expect(c.varianteSeleccionadaId).toBe(saved.varianteId);expect(c.datosVersionPrecargados).toBeTrue();
    c.irAlPaso(5);expect(c.pasoEditor).toBe(5);
    expect(c.simulacionExitosa).toBeFalse();expect(api.crear).not.toHaveBeenCalled();
    expect(f.nativeElement.textContent).not.toContain('se creará otra variante');
    expect(f.nativeElement.textContent).toContain('versión 2 de la variante 1');
  });

  it('empieza vacío, mantiene identidad de variante y exige avanzar de paso en paso', () => {
    const c=TestBed.createComponent(FormulasComponent).componentInstance;
    const saved=FORMULAS_CARGADAS.find(x=>x.codigo==='Hum')!.version;
    api.obtenerVersion.and.returnValue(of(saved));c.cargarBase(saved.id);
    c.crearNuevaVersion();c.iniciarNuevaVersion(false);
    expect(c.soloLectura).toBeFalse();expect(c.pasoEditor).toBe(1);expect(c.datosVersionPrecargados).toBeFalse();
    expect(c.varianteSeleccionadaId).toBe(saved.varianteId);expect(c.versionBase).toBe(saved.numeroVersion);
    for(const key of ['nombre','metodoNorma','limiteCuantificacion','expresion','unidadResultado'])
      expect(c.formulario.get(key)!.value).withContext(key).toBe('');
    expect(c.variables.length).toBe(1);expect(c.variables.at(0).get('etiqueta')!.value).toBe('');
    expect(c.constantes.length+c.dependencias.length+c.calculosDerivados.length).toBe(0);
    expect(c.valoresCasos).toEqual({});expect(c.casosPrueba.at(0).get('resultadoEsperado')!.value).toBe('');
    c.irAlPaso(5);expect(c.pasoEditor).toBe(1);c.continuarPaso();expect(c.pasoEditor).toBe(1);
    c.formulario.patchValue({nombre:'Humedad revisada',metodoNorma:'Método revisado'});
    c.continuarPaso();expect(c.pasoEditor).toBe(2);expect(api.crear).not.toHaveBeenCalled();
  });

  it('usa la última versión de la variante para numerar aunque se consulte una histórica', () => {
    const c=TestBed.createComponent(FormulasComponent).componentInstance;
    api.obtenerVersion.and.returnValue(of({...version,numeroVariante:1}));
    api.historial.and.returnValue(of({items:[{...version,numeroVersion:3}],pagina:1,haySiguiente:false}));
    c.cargarBase(version.id);c.versiones=[{...version,numeroVersion:3}];
    c.crearNuevaVersion();expect(c.numeroNuevaVersion).toBe(4);
    c.iniciarNuevaVersion(true);expect(c.numeroNuevaVersion).toBe(4);expect(c.versionBase).toBe(1);
  });

  it('muestra nombres en la expresión y conserva el identificador al insertar operadores', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    componente.variables.at(0).patchValue({nombre:'masa', etiqueta:'Peso de muestra', unidad:'g'});
    componente.formulario.controls.expresion.setValue('masa');
    expect(componente.expresionEditor('masa + 0.25')).toBe('Peso de muestra + 0,25');
    const editor = document.createElement('textarea');
    editor.value = 'Peso de muestra';
    editor.setSelectionRange(editor.value.length, editor.value.length);
    componente.registrarCursor(editor);
    componente.agregarToken('+', editor);
    expect(componente.formulario.controls.expresion.value).toBe('masa +');
  });

  it('muestra cantidades y órdenes aunque aún no tengan informes', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    api.usosVariante.and.returnValue(of({ varianteId: 'variante-1', totalOrdenes: 1, totalInformes: 0,
      pagina: 1, haySiguiente: false, items: [],
      ordenes: [{ ordenTrabajoId: 'ot-1', numeroOrden: 'OT-1', estado: 'EnEjecucion', versionesFormula: [1] }] }));
    componente.verUsos('variante-1');
    expect(componente.usosVariante?.totalOrdenes).toBe(1);
    expect(componente.usosVariante?.ordenes?.[0].numeroOrden).toBe('OT-1');
    expect(componente.cargandoUsos).toBeFalse();
  });

  it('limpia usos anteriores y permite reintentar un fallo', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    componente.varianteDeUsos = 'otra';
    componente.usosVariante = { varianteId: 'otra', totalOrdenes: 9, totalInformes: 9,
      pagina: 1, haySiguiente: false, items: [] };
    api.usosVariante.and.returnValue(throwError(() => new Error('Fallo de prueba')));
    componente.verUsos('variante-1');
    expect(componente.usosVariante).toBeUndefined();
    expect(componente.errorUsos).toContain('No se pudieron');
    expect(componente.cargandoUsos).toBeFalse();
  });

  it('cancela la consulta al cerrar y descarta una respuesta tardía', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    const respuesta = new Subject<UsosVarianteFormula>();
    api.usosVariante.and.returnValue(respuesta);
    componente.verUsos('variante-1', 2);
    componente.cerrarUsos();
    respuesta.next({ varianteId: 'variante-1', totalOrdenes: 0, totalInformes: 0,
      pagina: 2, haySiguiente: false, items: [] });
    expect(api.usosVariante).toHaveBeenCalledWith('variante-1', 2);
    expect(componente.varianteDeUsos).toBeUndefined();
    expect(componente.usosVariante).toBeUndefined();
  });

  it('abre Fórmulas sin descargar todas las versiones y busca en la pestaña activa', () => {
    const fixture = TestBed.createComponent(FormulasComponent);
    fixture.detectChanges();
    expect(api.buscarCatalogo).not.toHaveBeenCalled();
    fixture.componentInstance.cambiarPestana('editar');
    expect(api.buscarCatalogo).toHaveBeenCalledWith(1, '', true, undefined, undefined);
    expect(api.historial).not.toHaveBeenCalled();
  });

  it('rechaza símbolos duplicados sin llamar al servidor', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    componente.formulario.patchValue({ analisisId: 'analisis-1', expresion: 'masa + masa', unidadResultado: 'g' });
    componente.variables.at(0).patchValue({ nombre: 'masa', etiqueta: 'Masa 1', unidad: 'g' });
    componente.agregarVariable();
    componente.variables.at(1).patchValue({ nombre: 'MASA', etiqueta: 'Masa 2', unidad: 'g' });
    componente.crear();
    expect(componente.error).toContain('único');
    expect(api.crear).not.toHaveBeenCalled();
  });

  it('prueba una versión exclusivamente mediante la API', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    api.probar.and.returnValue(of({ resultado: '2.5000', unidad: 'g/mL', formulaVersionId: version.id }));
    componente.prepararPrueba(version);
    componente.actualizarValor('masa', '5.0');
    componente.actualizarValor('volumen', '2.0');
    componente.probar();
    expect(api.probar).toHaveBeenCalledWith(version.id, { masa: '5.0', volumen: '2.0' });
    expect(componente.resultadoPrueba).toBe('2.5000 g/mL');
  });

  it('carga una versión como base sin modificar el registro histórico', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;

    componente.usarComoBase(version);

    expect(componente.versionBase).toBe(1);
    expect(componente.formulario.controls.expresion.value).toBe('masa / volumen');
    expect(componente.variables.getRawValue()).toEqual(version.variables);
    expect(componente.aviso).toContain('versión nueva');
    expect(componente.varianteSeleccionadaId).toBe('variante-1');
  });

  it('obliga a elegir una variante y muestra únicamente su historial', () => {
    const fixture = TestBed.createComponent(FormulasComponent);
    const componente = fixture.componentInstance;
    const analisis = {
      id: 'analisis-1', codigo: 'DEN-01', nombre: 'Densidad', unidad: 'g/mL',
      tieneFormula: true, activo: true,
    };
    api.variantes.and.returnValue(of([
      { id: 'variante-1', cantidad: 2, activa: true, actual: { ...version, esDirecta: false, sinEntradas: false } },
      { id: 'variante-2', cantidad: 1, activa: true, actual: { ...version, esDirecta: false, sinEntradas: false } },
    ]));
    api.historial.and.returnValue(of({ items: [{ ...version, numeroVersion: 2 }, version], pagina: 1, haySiguiente: false }));

    componente.abrirEdicion(analisis);

    expect(componente.selectorVarianteAbierto).toBeTrue();
    expect(componente.editorAbierto).toBeFalse();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Unidad de medición:');
    expect(fixture.nativeElement.textContent).toContain('g/mL');
    expect(fixture.nativeElement.textContent).toContain('masa / volumen');
    componente.abrirVariante(analisis, 'variante-1');
    expect(componente.versiones.map((item) => item.numeroVersion)).toEqual([2, 1]);
    expect(componente.varianteSeleccionadaId).toBe('variante-1');
  });

  it('configura TN siempre como resultado directo comercial con método y unidad vacía', () => {
    const c = TestBed.createComponent(FormulasComponent).componentInstance;
    const producto = { id: 'tn', codigo: 'TN', nombre: 'Tabla Nutricional', unidad: 'N/A', tieneFormula: true, activo: true };
    c.catalogo = [producto]; c.analisis = [producto];
    c.crearOtraVariante(producto); c.elegirTipo('formula');
    expect(c.tipoCreacion).toBe('resultadoDirecto');
    expect(c.formulario.controls.soloCotizacion.value).toBeTrue();
    expect(c.formulario.controls.unidadResultado.value).toBe('');
    expect(c.formulario.controls.metodoNorma.value).toBe('Cálculo según Norma INEN 1334-2');
    api.crear.and.returnValue(of({ ...version, analisisId: 'tn', tipoConfiguracion: 'resultadoDirecto', soloCotizacion: true }));
    c.guardarResultadoDirecto();
    expect(api.crear).toHaveBeenCalledWith(jasmine.objectContaining({
      analisisId: 'tn', tipoConfiguracion: 'resultadoDirecto', soloCotizacion: true, unidadResultado: '',
    }));
    expect(c.aviso).toContain('no genera OT ni resultado');
  });

  it('permite crear un resultado directo indicando únicamente la unidad', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    const analisis = {
      id: 'analisis-1', codigo: 'DEN-01', nombre: 'Densidad', unidad: 'g/mL',
      tieneFormula: true, activo: true,
    };
    const directo: FormulaVersionRespuesta = {
      ...version,
      id: 'formula-2',
      numeroVersion: 2,
      expresion: 'resultado',
      estado: 'activa',
      tipoConfiguracion: 'resultadoDirecto',
      variables: [
        { nombre: 'resultado', etiqueta: 'Resultado obtenido', unidad: 'g/mL', tipo: 'decimal' },
      ],
    };
    componente.catalogo = [analisis];
    componente.analisis = [analisis];
    componente.crearOtraVariante(analisis);
    componente.elegirTipo('resultadoDirecto');
    componente.formulario.controls.unidadResultado.setValue('g/mL');
    componente.formulario.controls.metodoNorma.setValue('Método sintético de prueba');
    api.crear.and.returnValue(of(directo));

    componente.guardarResultadoDirecto();

    expect(api.crear).toHaveBeenCalledWith(jasmine.objectContaining({
      analisisId: 'analisis-1',
      tipoConfiguracion: 'resultadoDirecto',
      variables: [],
      casosPrueba: [],
      varianteId: undefined,
    }));
    expect(componente.aviso).toContain('cada orden');
    expect(componente.editorAbierto).toBeFalse();
  });

  it('retira una fórmula activa solo después de la confirmación doble', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    const activa = { ...version, estado: 'activa' as const };
    api.retirar.and.returnValue(of(undefined));
    componente.solicitarRetiro(activa);
    expect(api.retirar).not.toHaveBeenCalled();

    componente.confirmarRetiro();

    expect(api.retirar).toHaveBeenCalledOnceWith(activa.id);
    expect(componente.aviso).toContain('históricos');
  });

  it('limpia la comprobación anterior al cambiar de pestaña', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    componente.prepararPrueba(version);

    componente.cambiarPestana('crear');

    expect(componente.versionPrueba).toBeUndefined();
    expect(componente.resultadoPrueba).toBe('');
    expect(componente.editorAbierto).toBeFalse();
  });

  it('envía la búsqueda y el número de página al servidor', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    componente.filtroEdicion = 'cenizas';
    componente.buscarLista('editar', 2);
    expect(api.buscarCatalogo).toHaveBeenCalledWith(2, 'cenizas', true, undefined, undefined);
  });

  it('inserta un campo calculado exactamente en la selección del editor', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    componente.agregarCalculoDerivado();
    const control = componente.calculosDerivados.at(0).get('expresion')!;
    const editor = document.createElement('textarea');
    document.body.appendChild(editor);
    editor.value = 'humedad + fibra';
    editor.focus();
    componente.registrarCursor(editor);
    editor.setSelectionRange(10, 15);
    control.setValue(editor.value);

    componente.agregarTokenCalculo(0, 'cenizas', editor);

    expect(control.value).toBe('humedad + cenizas');
    editor.remove();
  });

  it('reemplaza un operador en el cursor sin duplicar espacios', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    const editor = document.createElement('textarea');
    document.body.appendChild(editor);
    editor.value = 'humedad + cenizas';
    editor.focus();
    componente.registrarCursor(editor);
    editor.setSelectionRange(8, 9);
    componente.formulario.controls.expresion.setValue(editor.value);

    componente.agregarToken('*', editor);

    expect(componente.formulario.controls.expresion.value).toBe('humedad * cenizas');
    editor.remove();
  });

  it('agrega al final cuando el usuario no ubicó el cursor en la expresión', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    const editor = document.createElement('textarea');
    editor.value = 'humedad';
    editor.setSelectionRange(0, 0);
    componente.formulario.controls.expresion.setValue(editor.value);

    componente.agregarToken('+', editor);

    expect(componente.formulario.controls.expresion.value).toBe('humedad +');
  });

  it('borra el operador inmediatamente anterior al cursor', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    const editor = document.createElement('textarea');
    document.body.appendChild(editor);
    editor.value = 'pesoCaja / / pesoMuestra';
    componente.formulario.controls.expresion.setValue(editor.value);
    editor.focus();
    componente.registrarCursor(editor);
    const cursor = editor.value.lastIndexOf('/') + 1;
    editor.setSelectionRange(cursor, cursor);

    componente.borrarTokenEnCursor(editor);

    expect(componente.formulario.controls.expresion.value).toBe('pesoCaja / pesoMuestra');
    editor.remove();
  });

  it('borra al final cuando el usuario no ubicó el cursor', () => {
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
    const editor = document.createElement('textarea');
    editor.value = 'pesoCaja + pesoMuestra';
    editor.setSelectionRange(0, 0);
    componente.formulario.controls.expresion.setValue(editor.value);

    componente.borrarTokenEnCursor(editor);

    expect(componente.formulario.controls.expresion.value).toBe('pesoCaja +');
  });

  it('mantiene y ejecuta el botón de campo durante la secuencia física del clic', async () => {
    const fixture = TestBed.createComponent(FormulasComponent);
    const componente = fixture.componentInstance;
    componente.editorAbierto = true;
    componente.pasoEditor = 4;
    componente.variables.at(0).patchValue({
      nombre: 'pesoCaja',
      etiqueta: 'Peso de caja',
      unidad: 'g',
      tipo: 'decimal',
    });
    componente.agregarCalculoDerivado();
    fixture.detectChanges();
    const tarjeta = fixture.nativeElement.querySelector('.calculo-derivado') as HTMLElement;
    const editor = tarjeta.querySelector('textarea') as HTMLTextAreaElement;
    const botonCampo = [...tarjeta.querySelectorAll('button')]
      .find((boton: Element) => boton.textContent?.trim() === 'Peso de caja') as HTMLButtonElement;

    editor.focus();
    editor.setSelectionRange(0, 0);
    botonCampo.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(botonCampo.isConnected).toBeTrue();
    botonCampo.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    botonCampo.click();

    expect(componente.calculosDerivados.at(0).get('expresion')?.value).toBe('pesoCaja');
  });

  it('muestra y ejecuta borrar y limpiar en cada variable calculada', () => {
    const fixture = TestBed.createComponent(FormulasComponent);
    const componente = fixture.componentInstance;
    componente.editorAbierto = true;
    componente.pasoEditor = 4;
    componente.agregarCalculoDerivado();
    const control = componente.calculosDerivados.at(0).get('expresion')!;
    control.setValue('humedad + cenizas');
    fixture.detectChanges();
    const tarjeta = fixture.nativeElement.querySelector('.calculo-derivado') as HTMLElement;
    const editor = tarjeta.querySelector('textarea') as HTMLTextAreaElement;
    const borrar = tarjeta.querySelector(
      'button[aria-label="Borrar elemento anterior"]',
    ) as HTMLButtonElement;
    const limpiar = [...tarjeta.querySelectorAll('button')].find(
      (boton) => boton.textContent?.trim() === 'Limpiar',
    ) as HTMLButtonElement;

    editor.focus();
    editor.setSelectionRange(editor.value.length, editor.value.length);
    borrar.click();
    expect(control.value).toBe('humedad +');

    limpiar.click();
    expect(control.value).toBe('');
  });

  it('muestra un cursor nativo y bloquea letras escritas en la expresión', () => {
    const fixture = TestBed.createComponent(FormulasComponent);
    fixture.componentInstance.editorAbierto = true;
    fixture.componentInstance.pasoEditor = 4;
    fixture.detectChanges();
    const editor = fixture.nativeElement.querySelector(
      'textarea.editor-tokenizado[rows="3"]',
    ) as HTMLTextAreaElement;
    const intento = new InputEvent('beforeinput', {
      bubbles: true,
      cancelable: true,
      data: 'texto manual',
      inputType: 'insertText',
    });

    expect(editor.readOnly).toBeFalse();
    expect(editor.getAttribute('aria-readonly')).toBeNull();
    expect(editor.dispatchEvent(intento)).toBeFalse();
    expect(editor.value).toBe('');
  });
});
