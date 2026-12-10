import { formatDate } from '@angular/common';
import { Inject, LOCALE_ID, Pipe, PipeTransform } from '@angular/core';
import { fechaDocumentalAVista, fechaNormalizada } from './fecha-formato';

export type FormatoFechaApp = 'fecha' | 'hora' | 'segundos' | 'horaSimple';

/**
 * Formato global de fechas de la aplicación: DD-MM-AAAA.
 * Las fechas sin hora se muestran sin conversión de zona para no perder el día.
 */
@Pipe({ name: 'fechaApp', standalone: true, pure: true })
export class FechaAppPipe implements PipeTransform {
  constructor(@Inject(LOCALE_ID) private readonly locale: string) {}

  transform(valor: string | Date | null | undefined, formato: FormatoFechaApp = 'fecha', zona?: string): string {
    if (valor === null || valor === undefined || valor === '') return '';
    if (typeof valor === 'string') {
      const texto = valor.trim();
      const normalizada = fechaNormalizada(texto);
      if (normalizada && !normalizada.includes('T'))
        return formato === 'horaSimple' ? '' : fechaDocumentalAVista(normalizada, false);
      if (normalizada.includes('T') && !/[Zz]|[+-]\d{2}:\d{2}$/.test(texto))
        return fechaDocumentalAVista(normalizada, formato !== 'fecha');
    }
    const patron = formato === 'fecha' ? 'dd-MM-yyyy'
      : formato === 'horaSimple' ? 'hh:mm a' : "dd-MM-yyyy / hh:mm a";
    return formatDate(valor, patron, this.locale, zona).replace(/a\.?\s*m\.?/gi, 'am').replace(/p\.?\s*m\.?/gi, 'pm');
  }
}
