import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { InformesService } from './informes.service';
import { ERROR_SILENCIOSO } from '../interceptors/error.interceptor';

describe('InformesService', () => {
  let servicio: InformesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(InformesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta la bandeja, crea la vista previa y emite con idempotencia', () => {
    servicio.listar().subscribe((items) => expect(items[0].numeroOrden).toBe('AL-2026-00001'));
    http.expectOne('/api/v1/informes').flush([{ ordenTrabajoId: 'ot-1', numeroOrden: 'AL-2026-00001', cantidadAnalisis: 1 }]);

    servicio.crearVistaPrevia('ot-1').subscribe((resultado) => expect(resultado.id).toBe('inf-1'));
    const previa = http.expectOne('/api/v1/ot/ot-1/informes/vista-previa');
    expect(previa.request.method).toBe('POST'); previa.flush({ id: 'inf-1' });

    servicio.emitir('inf-1', 'operacion-1').subscribe((resultado) => expect(resultado.documentoFinalId).toBe('doc-1'));
    const emitir = http.expectOne('/api/v1/informes/inf-1/emitir');
    expect(emitir.request.method).toBe('POST');
    expect(emitir.request.headers.get('Idempotency-Key')).toBe('operacion-1');
    emitir.flush({ id: 'inf-1', ordenTrabajoId: 'ot-1', documentoFinalId: 'doc-1' });
  });

  it('solicita la vista previa y el documento final como PDF', () => {
    servicio.vistaPrevia('inf-1').subscribe((archivo) => expect(archivo.type).toBe('application/pdf'));
    http.expectOne('/api/v1/informes/inf-1/vista-previa').flush(new Blob([], { type: 'application/pdf' }));

    servicio.descargar('inf-1').subscribe((archivo) => expect(archivo.type).toBe('application/pdf'));
    http.expectOne('/api/v1/informes/inf-1/documento').flush(new Blob([], { type: 'application/pdf' }));
  });

  it('reemite un informe con el formato vigente y una clave idempotente', () => {
    servicio.reemitirFormato('inf-1', 'reemitir-4474-1').subscribe((resultado) => {
      expect(resultado.id).toBe('inf-2');
      expect(resultado.numeroVersion).toBe(2);
    });
    const solicitud = http.expectOne('/api/v1/informes/inf-1/reemitir-formato');
    expect(solicitud.request.method).toBe('POST');
    expect(solicitud.request.headers.get('Idempotency-Key')).toBe('reemitir-4474-1');
    solicitud.flush({ id: 'inf-2', ordenTrabajoId: 'ot-1', numeroVersion: 2, estado: 'Emitido' });
  });

  it('consulta la firma activa sin mostrar un error global cuando aún no existe', () => {
    servicio.obtenerFirmaActiva().subscribe({ error: () => undefined });
    const firma = http.expectOne('/api/v1/firmas/activa');
    expect(firma.request.context.get(ERROR_SILENCIOSO)).toBeTrue();
    firma.flush(null, { status: 404, statusText: 'No encontrado' });
  });

  it('envía la huella al guardar datos complementarios del informe', () => {
    servicio.obtenerDatos('inf-1').subscribe((respuesta) => expect(respuesta.snapshotSha256).toBe('huella-anterior'));
    const datos = http.expectOne('/api/v1/informes/inf-1/datos');
    expect(datos.request.method).toBe('GET');
    datos.flush({ datos: { organolepticos: [] }, snapshotSha256: 'huella-anterior' });

    servicio.guardarComplementos('inf-1', {
      snapshotSha256: 'huella-anterior', fechaHoraTomaMuestra: '', lugarTomaMuestra: '',
      responsableToma: '', muestraTomadaPor: '', periodoEnsayo: '', temperaturaRecepcion: '',
      condicionRecepcion: '', contenidoEncontrado: '', organolepticos: [{ parametro: 'Color', resultado: 'Blanco' }],
      equivalencias: '', notas: '', notaDescargo: '', comentarios: '', tituloComplementario: '', anexos: [],
    }).subscribe();
    const guardar = http.expectOne('/api/v1/informes/inf-1/complementos');
    expect(guardar.request.method).toBe('PUT');
    expect(guardar.request.body.snapshotSha256).toBe('huella-anterior');
    expect(guardar.request.body.organolepticos).toEqual([{ parametro: 'Color', resultado: 'Blanco' }]);
    guardar.flush({ datos: { organolepticos: [] }, snapshotSha256: 'huella-nueva' });
  });

  it('administra firma, autorización, corrección y anulación', () => {
    const archivo = new File([new Uint8Array([1, 2])], 'firma.png', { type: 'image/png' });
    servicio.registrarFirma(archivo).subscribe();
    const firma = http.expectOne('/api/v1/firmas');
    expect(firma.request.body instanceof FormData).toBeTrue(); firma.flush({ id: 'f-1' });

    servicio.autorizar('inf-1', 'f-1', 's-1').subscribe();
    const autorizar = http.expectOne('/api/v1/informes/inf-1/autorizar');
    expect(autorizar.request.body).toEqual({ firmaId: 'f-1', selloId: 's-1' });
    autorizar.flush(null);
    servicio.solicitarCorreccion('inf-1', 'Revisar unidad').subscribe();
    http.expectOne('/api/v1/informes/inf-1/solicitar-correccion').flush(null);
    servicio.anular('inf-1', 'Documento reemplazado').subscribe();
    http.expectOne('/api/v1/informes/inf-1/anular').flush(null);
  });
});
