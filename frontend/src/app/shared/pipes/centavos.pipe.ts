/**
 * Centavos inteiros para texto. Por padrao com o prefixo de real;
 * `{{ valor | centavos: 'sem-prefixo' }}` devolve so o numero.
 */
import { Pipe, type PipeTransform } from '@angular/core';

import { formatarCentavos, formatarReal } from '../../core/dinheiro';

@Pipe({ name: 'centavos' })
export class CentavosPipe implements PipeTransform {
  transform(valor: number | null | undefined, formato: 'real' | 'sem-prefixo' = 'real'): string {
    if (valor == null) {
      return '';
    }
    return formato === 'real' ? formatarReal(valor) : formatarCentavos(valor);
  }
}
