/**
 * Regras de dinheiro do RenegociaPJ, portadas de prototipo/js/dinheiro.js.
 *
 * Todo valor e inteiro em centavos. A soma das parcelas fecha com o total
 * ao centavo e a sobra do arredondamento vai na primeira parcela.
 *
 * Este modulo vive no lado do backend simulado: na Etapa 3 a mesma logica
 * roda na Lambda e a tela passa a so renderizar o que a API devolve.
 */
import type { OpcaoParcelamento } from './modelos';

/** Prazos oferecidos. Fora desta lista nao existe opcao. */
export const PRAZOS: readonly number[] = [1, 6, 12, 24];

/** Desconto por prazo, em pontos percentuais. */
export const TABELA_DESCONTO: Readonly<Record<number, number>> = {
  1: 40,
  6: 25,
  12: 15,
  24: 0,
};

/** Parcela minima de R$ 100,00. */
export const PARCELA_MINIMA_CENTAVOS = 10_000;

/** Acima deste atraso o prazo maximo cai para 12x. */
export const DIAS_ATRASO_LIMITE = 360;
const PRAZO_MAXIMO_PADRAO = 24;
const PRAZO_MAXIMO_ATRASO_ALTO = 12;

function exigirInteiroNaoNegativo(valor: number, nome: string): number {
  if (!Number.isInteger(valor) || valor < 0) {
    throw new TypeError(`${nome} deve ser inteiro em centavos, nao negativo. Recebido: ${valor}`);
  }
  return valor;
}

function exigirPrazoValido(qtdParcelas: number): number {
  if (!PRAZOS.includes(qtdParcelas)) {
    throw new RangeError(`Prazo invalido: ${qtdParcelas}. Permitidos: ${PRAZOS.join(', ')}`);
  }
  return qtdParcelas;
}

/** Prazo maximo permitido para a divida. */
export function prazoMaximo(diasAtraso: number): number {
  exigirInteiroNaoNegativo(diasAtraso, 'diasAtraso');
  return diasAtraso > DIAS_ATRASO_LIMITE ? PRAZO_MAXIMO_ATRASO_ALTO : PRAZO_MAXIMO_PADRAO;
}

/** Prazos que a divida aceita, ja cortados pelo teto de atraso. */
export function prazosPermitidos(diasAtraso: number): number[] {
  const teto = prazoMaximo(diasAtraso);
  return PRAZOS.filter((prazo) => prazo <= teto);
}

export interface ResultadoDesconto {
  readonly percentualDesconto: number;
  readonly descontoCentavos: number;
  readonly totalComDescontoCentavos: number;
}

/**
 * Desconto de um prazo sobre o total. O desconto e arredondado para o centavo
 * mais proximo e o valor com desconto e sempre `total - desconto`, entao os
 * dois sempre reconstroem o total.
 */
export function calcularDesconto(totalCentavos: number, qtdParcelas: number): ResultadoDesconto {
  exigirInteiroNaoNegativo(totalCentavos, 'totalCentavos');
  exigirPrazoValido(qtdParcelas);

  const percentualDesconto = TABELA_DESCONTO[qtdParcelas] ?? 0;
  const descontoCentavos = Math.round((totalCentavos * percentualDesconto) / 100);

  return {
    percentualDesconto,
    descontoCentavos,
    totalComDescontoCentavos: totalCentavos - descontoCentavos,
  };
}

/**
 * Divide um valor em parcelas inteiras. A sobra do arredondamento vai toda na
 * primeira parcela, entao a soma fecha com o valor ao centavo.
 */
export function dividirParcelas(valorCentavos: number, qtdParcelas: number): number[] {
  exigirInteiroNaoNegativo(valorCentavos, 'valorCentavos');
  if (!Number.isInteger(qtdParcelas) || qtdParcelas < 1) {
    throw new RangeError(`qtdParcelas deve ser inteiro >= 1. Recebido: ${qtdParcelas}`);
  }

  const base = Math.floor(valorCentavos / qtdParcelas);
  const sobra = valorCentavos - base * qtdParcelas;

  const parcelas = new Array<number>(qtdParcelas).fill(base);
  parcelas[0] = base + sobra;

  return parcelas;
}

/**
 * Parcelas de uma opcao, na ordem. Reconstroi a lista a partir dos dois
 * valores que a API devolveu — nao recalcula a divisao — para a tela mostrar
 * exatamente o que o backend decidiu.
 */
export function parcelasDaOpcao(opcao: OpcaoParcelamento): number[] {
  const parcelas = new Array<number>(opcao.qtdParcelas).fill(opcao.valorParcelaCentavos);
  parcelas[0] = opcao.valorPrimeiraParcelaCentavos;
  return parcelas;
}

/** Monta uma opcao de parcelamento completa para um prazo. */
export function montarOpcao(totalCentavos: number, qtdParcelas: number): OpcaoParcelamento {
  const desconto = calcularDesconto(totalCentavos, qtdParcelas);
  const parcelas = dividirParcelas(desconto.totalComDescontoCentavos, qtdParcelas);

  return {
    qtdParcelas,
    percentualDesconto: desconto.percentualDesconto,
    descontoCentavos: desconto.descontoCentavos,
    totalComDescontoCentavos: desconto.totalComDescontoCentavos,
    valorPrimeiraParcelaCentavos: parcelas[0],
    valorParcelaCentavos: parcelas[parcelas.length - 1],
  };
}

/**
 * Opcoes validas para a divida: respeita o teto de atraso e descarta todo
 * prazo cuja menor parcela fique abaixo do minimo.
 */
export function montarOpcoes(totalCentavos: number, diasAtraso: number): OpcaoParcelamento[] {
  return prazosPermitidos(diasAtraso)
    .map((prazo) => montarOpcao(totalCentavos, prazo))
    .filter((opcao) => opcao.valorParcelaCentavos >= PARCELA_MINIMA_CENTAVOS);
}

/** Soma uma lista de centavos. */
export function somar(valores: readonly number[]): number {
  return valores.reduce((total, valor) => total + exigirInteiroNaoNegativo(valor, 'valor'), 0);
}

/** Centavos para o padrao brasileiro, sem prefixo: 1234567 -> "12.345,67". */
export function formatarCentavos(centavos: number): string {
  exigirInteiroNaoNegativo(centavos, 'centavos');

  const inteiros = Math.floor(centavos / 100);
  const resto = centavos % 100;
  const inteirosTexto = String(inteiros).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${inteirosTexto},${String(resto).padStart(2, '0')}`;
}

/** Centavos com prefixo de real: 1234567 -> "R$ 12.345,67". */
export function formatarReal(centavos: number): string {
  return `R$ ${formatarCentavos(centavos)}`;
}
