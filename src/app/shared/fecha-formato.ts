const DOS = (numero: number): string => String(numero).padStart(2, '0');

/** Comprueba que día, mes y año formen una fecha real. */
export function fechaReal(anio: number, mes: number, dia: number): boolean {
  if (!Number.isInteger(anio) || !Number.isInteger(mes) || !Number.isInteger(dia)) return false;
  if (anio < 1900 || anio > 2200 || mes < 1 || mes > 12 || dia < 1) return false;
  return dia <= new Date(anio, mes, 0).getDate();
}

/** Convierte una fecha ISO (YYYY-MM-DD) a la vista DD-MM-AAAA sin desplazar el día. */
export function fechaIsoAVista(valor: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor.trim());
  return partes ? `${partes[3]}-${partes[2]}-${partes[1]}` : '';
}

/** Convierte una fecha y hora ISO (YYYY-MM-DDTHH:mm) a la vista DD-MM-AAAA HH:mm. */
export function fechaHoraIsoAVista(valor: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(valor.trim());
  if (!partes) return '';
  const hora = Number(partes[4]);
  return `${partes[3]}-${partes[2]}-${partes[1]} / ${DOS(hora % 12 || 12)}:${partes[5]} ${hora >= 12 ? 'pm' : 'am'}`;
}

/** Acepta DD-MM-AAAA, DD/MM/AAAA, DD.MM.AAAA o DDMMAAAA y devuelve ISO. */
export function fechaVistaAIso(texto: string): string {
  const limpio = texto.trim();
  let dia = 0;
  let mes = 0;
  let anio = 0;
  const conSeparadores = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(limpio);
  if (conSeparadores) {
    dia = Number(conSeparadores[1]);
    mes = Number(conSeparadores[2]);
    anio = Number(conSeparadores[3]);
  } else {
    const compacta = /^(\d{2})(\d{2})(\d{4})$/.exec(limpio.replace(/[\s-]/g, ''));
    if (!compacta) return '';
    dia = Number(compacta[1]);
    mes = Number(compacta[2]);
    anio = Number(compacta[3]);
  }
  return fechaReal(anio, mes, dia) ? `${anio}-${DOS(mes)}-${DOS(dia)}` : '';
}

/** Acepta DD-MM-AAAA HH:mm (o variantes) y devuelve ISO para el modelo. */
export function fechaHoraVistaAIso(texto: string): string {
  const limpio = texto.trim();
  const partes = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?:[ T](\d{1,2}):?(\d{2}))?$/.exec(limpio);
  if (!partes) return '';
  const dia = Number(partes[1]);
  const mes = Number(partes[2]);
  const anio = Number(partes[3]);
  const hora = partes[4] === undefined ? 0 : Number(partes[4]);
  const minuto = partes[5] === undefined ? 0 : Number(partes[5]);
  if (!fechaReal(anio, mes, dia) || hora > 23 || minuto > 59) return '';
  return `${anio}-${DOS(mes)}-${DOS(dia)}T${DOS(hora)}:${DOS(minuto)}`;
}

/** Mes documental MM-AAAA; devuelve YYYY-MM. */
export function mesVistaAIso(texto: string): string {
  const partes = /^(\d{1,2})[-/.](\d{4})$/.exec(texto.trim());
  if (!partes) return '';
  const mes = Number(partes[1]);
  const anio = Number(partes[2]);
  return anio >= 1900 && anio <= 2200 && mes >= 1 && mes <= 12 ? `${anio}-${DOS(mes)}` : '';
}

/** YYYY-MM a la vista MM-AAAA. */
export function mesIsoAVista(valor: string): string {
  const partes = /^(\d{4})-(\d{2})$/.exec(valor.trim());
  return partes ? `${partes[2]}-${partes[1]}` : '';
}

/** Formatea la vista de una fecha documental ya normalizada. */
export function fechaDocumentalAVista(valor: string, conHora: boolean): string {
  const texto = valor.trim();
  if (!texto) return '';
  const iso = fechaNormalizada(texto);
  if (/^\d{4}-\d{2}$/.test(iso)) return mesIsoAVista(iso);
  return (conHora && iso.includes('T') ? fechaHoraIsoAVista(iso) : fechaIsoAVista(iso.slice(0, 10))) || '';
}

/** Lee contratos ISO y formatos históricos sin interpretar MM-YYYY como un día. */
export function fechaNormalizada(valor: string): string {
  const texto = valor.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.exec(texto);
  if (iso) {
    if (!fechaReal(+iso[1], +iso[2], +iso[3]) || (iso[4] !== undefined && (+iso[4] > 23 || +iso[5] > 59))) return '';
    return `${iso[1]}-${iso[2]}-${iso[3]}${iso[4] === undefined ? '' : `T${iso[4]}:${iso[5]}`}`;
  }
  const mes = /^(\d{4})-(\d{2})$/.exec(texto);
  if (mes) return mesVistaAIso(`${mes[2]}-${mes[1]}`);
  const hora = /^(\d{2}[-/.]\d{2}[-/.]\d{4})(?:\s*\/\s*|\s+)(\d{1,2}):(\d{2})(?:\s*(am|pm))?$/i.exec(texto);
  if (hora) {
    const fecha = fechaVistaAIso(hora[1]);
    let h = Number(hora[2]);
    if (!fecha || +hora[3] > 59 || h > (hora[4] ? 12 : 23) || (hora[4] && h < 1)) return '';
    if (hora[4]) h = h % 12 + (hora[4].toLowerCase() === 'pm' ? 12 : 0);
    return `${fecha}T${DOS(h)}:${hora[3]}`;
  }
  return fechaVistaAIso(texto) || mesVistaAIso(texto);
}

/** Clave comparable por precisión, sin inventar un día para los meses. */
export function claveFecha(valor: string): string { return fechaNormalizada(valor).slice(0, 10); }
