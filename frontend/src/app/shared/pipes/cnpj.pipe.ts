/** Formata 14 digitos como 00.000.000/0000-00. */
import { Pipe, type PipeTransform } from '@angular/core';

import { formatarCnpj } from '../../core/formato';

@Pipe({ name: 'cnpj' })
export class CnpjPipe implements PipeTransform {
  transform(valor: string | null | undefined): string {
    return formatarCnpj(valor);
  }
}
