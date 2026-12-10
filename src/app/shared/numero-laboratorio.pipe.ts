import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'numeroLaboratorio', standalone: true })
export class NumeroLaboratorioPipe implements PipeTransform {
  transform(valor: unknown): string {
    if (valor === null || valor === undefined) return '';
    return String(valor).replace(/(?<![\d.,])\d+(?:\.\d+)?(?![\d.,])/g, numero => {
      const [entero, decimal] = numero.split('.');
      return entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (decimal === undefined ? '' : ',' + decimal);
    });
  }
}
