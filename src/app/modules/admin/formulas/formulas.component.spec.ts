import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { FormulaVersionRespuesta, FormulasService } from '../../../core/services/formulas.service';
import { FormulasComponent } from './formulas.component';

describe('FormulasComponent', () => {
  let api: jasmine.SpyObj<FormulasService>;
  let http: HttpTestingController;
  const version: FormulaVersionRespuesta = {
    id: 'formula-1', analisisId: 'analisis-1', varianteId: 'variante-1', numeroVersion: 1,
    expresion: 'masa / volumen', unidadResultado: 'g/mL', escalaResultado: 4,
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
      'buscarCatalogo', 'historial', 'variantes', 'obtenerVersion', 'crear', 'probar', 'validar', 'aprobar', 'activar', 'retirar',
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
    const componente = TestBed.createComponent(FormulasComponent).componentInstance;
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
    componente.abrirVariante(analisis, 'variante-1');
    expect(componente.versiones.map((item) => item.numeroVersion)).toEqual([2, 1]);
    expect(componente.varianteSeleccionadaId).toBe('variante-1');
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

  it('muestra un cursor nativo y bloquea la edición manual de la expresión', () => {
    const fixture = TestBed.createComponent(FormulasComponent);
    fixture.componentInstance.editorAbierto = true;
    fixture.componentInstance.pasoEditor = 4;
    fixture.detectChanges();
    const editor = fixture.nativeElement.querySelector(
      'textarea[formControlName="expresion"]',
    ) as HTMLTextAreaElement;
    const intento = new InputEvent('beforeinput', {
      bubbles: true,
      cancelable: true,
      data: 'texto manual',
      inputType: 'insertText',
    });

    expect(editor.readOnly).toBeFalse();
    expect(editor.getAttribute('aria-readonly')).toBe('true');
    expect(editor.dispatchEvent(intento)).toBeFalse();
    expect(editor.value).toBe('');
  });
});
