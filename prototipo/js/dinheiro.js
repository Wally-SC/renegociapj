/**
 * dinheiro.js — regras de dinheiro do RenegociaPJ.
 *
 * Todo valor neste modulo e inteiro, em centavos. Nunca float.
 * A mesma logica sera reimplementada na Lambda (Etapa 3) e portada
 * para o Angular (Etapa 2); este arquivo e a referencia.
 */
(function (raiz) {
  'use strict';

  /** Prazos oferecidos. Fora desta lista nao existe opcao. */
  var PRAZOS = [1, 6, 12, 24];

  /** Desconto por prazo, em pontos percentuais. */
  var TABELA_DESCONTO = { 1: 40, 6: 25, 12: 15, 24: 0 };

  /** Parcela minima de R$ 100,00. */
  var PARCELA_MINIMA_CENTAVOS = 10000;

  /** Acima deste atraso o prazo maximo cai para 12x. */
  var DIAS_ATRASO_LIMITE = 360;
  var PRAZO_MAXIMO_PADRAO = 24;
  var PRAZO_MAXIMO_ATRASO_ALTO = 12;

  function exigirInteiroNaoNegativo(valor, nome) {
    if (!Number.isInteger(valor) || valor < 0) {
      throw new TypeError(nome + ' deve ser inteiro em centavos, nao negativo. Recebido: ' + valor);
    }
    return valor;
  }

  function exigirPrazoValido(qtdParcelas) {
    if (PRAZOS.indexOf(qtdParcelas) === -1) {
      throw new RangeError('Prazo invalido: ' + qtdParcelas + '. Permitidos: ' + PRAZOS.join(', '));
    }
    return qtdParcelas;
  }

  /**
   * Prazo maximo permitido para a divida.
   * @param {number} diasAtraso
   * @returns {number}
   */
  function prazoMaximo(diasAtraso) {
    exigirInteiroNaoNegativo(diasAtraso, 'diasAtraso');
    return diasAtraso > DIAS_ATRASO_LIMITE ? PRAZO_MAXIMO_ATRASO_ALTO : PRAZO_MAXIMO_PADRAO;
  }

  /**
   * Prazos que a divida aceita, ja cortados pelo teto de atraso.
   * @param {number} diasAtraso
   * @returns {number[]}
   */
  function prazosPermitidos(diasAtraso) {
    var teto = prazoMaximo(diasAtraso);
    return PRAZOS.filter(function (prazo) {
      return prazo <= teto;
    });
  }

  /**
   * Desconto de um prazo sobre o total.
   * O desconto e arredondado para o centavo mais proximo; o valor com
   * desconto e sempre total - desconto, entao os dois sempre fecham.
   * @param {number} totalCentavos
   * @param {number} qtdParcelas
   */
  function calcularDesconto(totalCentavos, qtdParcelas) {
    exigirInteiroNaoNegativo(totalCentavos, 'totalCentavos');
    exigirPrazoValido(qtdParcelas);

    var percentual = TABELA_DESCONTO[qtdParcelas];
    var descontoCentavos = Math.round((totalCentavos * percentual) / 100);

    return {
      percentualDesconto: percentual,
      descontoCentavos: descontoCentavos,
      totalComDescontoCentavos: totalCentavos - descontoCentavos
    };
  }

  /**
   * Divide um valor em parcelas inteiras. A sobra do arredondamento
   * vai toda na primeira parcela, entao a soma fecha com o valor ao centavo.
   * @param {number} valorCentavos
   * @param {number} qtdParcelas
   * @returns {number[]} uma posicao por parcela, em centavos
   */
  function dividirParcelas(valorCentavos, qtdParcelas) {
    exigirInteiroNaoNegativo(valorCentavos, 'valorCentavos');
    if (!Number.isInteger(qtdParcelas) || qtdParcelas < 1) {
      throw new RangeError('qtdParcelas deve ser inteiro >= 1. Recebido: ' + qtdParcelas);
    }

    var base = Math.floor(valorCentavos / qtdParcelas);
    var sobra = valorCentavos - base * qtdParcelas;

    var parcelas = new Array(qtdParcelas);
    for (var i = 0; i < qtdParcelas; i++) {
      parcelas[i] = base;
    }
    parcelas[0] = base + sobra;

    return parcelas;
  }

  /**
   * Monta uma opcao de parcelamento completa para um prazo.
   * @param {number} totalCentavos
   * @param {number} qtdParcelas
   */
  function montarOpcao(totalCentavos, qtdParcelas) {
    var desconto = calcularDesconto(totalCentavos, qtdParcelas);
    var parcelas = dividirParcelas(desconto.totalComDescontoCentavos, qtdParcelas);

    return {
      qtdParcelas: qtdParcelas,
      percentualDesconto: desconto.percentualDesconto,
      descontoCentavos: desconto.descontoCentavos,
      totalComDescontoCentavos: desconto.totalComDescontoCentavos,
      valorPrimeiraParcelaCentavos: parcelas[0],
      valorParcelaCentavos: parcelas[parcelas.length - 1],
      parcelasCentavos: parcelas
    };
  }

  /**
   * Opcoes validas para a divida: respeita o teto de atraso e
   * descarta todo prazo cuja menor parcela fique abaixo do minimo.
   * @param {number} totalCentavos
   * @param {number} diasAtraso
   */
  function montarOpcoes(totalCentavos, diasAtraso) {
    return prazosPermitidos(diasAtraso)
      .map(function (prazo) {
        return montarOpcao(totalCentavos, prazo);
      })
      .filter(function (opcao) {
        return opcao.valorParcelaCentavos >= PARCELA_MINIMA_CENTAVOS;
      });
  }

  /**
   * Soma uma lista de centavos. Usada nos testes e no resumo da tela.
   * @param {number[]} valores
   * @returns {number}
   */
  function somar(valores) {
    return valores.reduce(function (acumulado, valor) {
      return acumulado + exigirInteiroNaoNegativo(valor, 'valor da lista');
    }, 0);
  }

  /**
   * Centavos para texto no padrao brasileiro, sem o prefixo.
   * @param {number} centavos
   * @returns {string} ex.: 1234567 -> "12.345,67"
   */
  function formatarCentavos(centavos) {
    exigirInteiroNaoNegativo(centavos, 'centavos');

    var inteiros = Math.floor(centavos / 100);
    var resto = centavos % 100;
    var inteirosTexto = String(inteiros).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    return inteirosTexto + ',' + String(resto).padStart(2, '0');
  }

  /**
   * Centavos para texto com prefixo de real.
   * @param {number} centavos
   * @returns {string} ex.: 1234567 -> "R$ 12.345,67"
   */
  function formatarReal(centavos) {
    return 'R$ ' + formatarCentavos(centavos);
  }

  var api = {
    PRAZOS: PRAZOS,
    TABELA_DESCONTO: TABELA_DESCONTO,
    PARCELA_MINIMA_CENTAVOS: PARCELA_MINIMA_CENTAVOS,
    DIAS_ATRASO_LIMITE: DIAS_ATRASO_LIMITE,
    prazoMaximo: prazoMaximo,
    prazosPermitidos: prazosPermitidos,
    calcularDesconto: calcularDesconto,
    dividirParcelas: dividirParcelas,
    montarOpcao: montarOpcao,
    montarOpcoes: montarOpcoes,
    somar: somar,
    formatarCentavos: formatarCentavos,
    formatarReal: formatarReal
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    raiz.Dinheiro = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
