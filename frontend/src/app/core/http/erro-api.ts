/** Traduz qualquer falha HTTP para o envelope unico de erro do contrato. */
import { HttpErrorResponse } from '@angular/common/http';

import type { CodigoErro, ErroApi } from '../modelos';

function pareceEnvelope(valor: unknown): valor is ErroApi {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    typeof (valor as { codigo?: unknown }).codigo === 'string' &&
    typeof (valor as { mensagem?: unknown }).mensagem === 'string'
  );
}

export function paraErroApi(erro: unknown): ErroApi {
  if (erro instanceof HttpErrorResponse && pareceEnvelope(erro.error)) {
    return erro.error;
  }

  return {
    codigo: 'ERRO_INTERNO' satisfies CodigoErro,
    mensagem: 'Algo falhou do nosso lado. Tente novamente em alguns instantes.',
  };
}

export function ehCodigo(erro: unknown, codigo: CodigoErro): boolean {
  return paraErroApi(erro).codigo === codigo;
}
