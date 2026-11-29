/**
 * mock.js — dados ficticios da Etapa 1.
 *
 * Nada aqui vem de base real. Os valores existem para exercitar as regras:
 *  - div-002 tem diasAtraso > 360, entao o prazo maximo cai para 12x;
 *  - div-003 e pequena, entao a parcela minima de R$ 100,00 derruba o 24x.
 * Na Etapa 3 estes objetos sao substituidos pelas respostas da Lambda.
 */
(function (raiz) {
  'use strict';

  var EMPRESA = {
    cnpj: '12345678000190',
    razaoSocial: 'Marmoraria Vale Verde LTDA',
    nomeFantasia: 'Vale Verde'
  };

  var DIVIDAS = [
    {
      id: 'div-001',
      contrato: '4471-9',
      produto: 'Capital de giro',
      valorTotalCentavos: 1245000,
      diasAtraso: 95,
      vencimentoOriginal: '2026-08-25',
      composicao: {
        principalCentavos: 1050000,
        multaCentavos: 21000,
        jurosMoraCentavos: 63000,
        encargosCentavos: 111000
      }
    },
    {
      id: 'div-002',
      contrato: '7788-2',
      produto: 'Antecipacao de recebiveis',
      valorTotalCentavos: 890000,
      diasAtraso: 412,
      vencimentoOriginal: '2025-10-12',
      composicao: {
        principalCentavos: 700000,
        multaCentavos: 14000,
        jurosMoraCentavos: 98000,
        encargosCentavos: 78000
      }
    },
    {
      id: 'div-003',
      contrato: '3310-5',
      produto: 'Cartao empresarial',
      valorTotalCentavos: 180000,
      diasAtraso: 40,
      vencimentoOriginal: '2026-10-19',
      composicao: {
        principalCentavos: 160000,
        multaCentavos: 3200,
        jurosMoraCentavos: 6400,
        encargosCentavos: 10400
      }
    },
    {
      id: 'div-004',
      contrato: '9052-7',
      produto: 'Conta garantida',
      valorTotalCentavos: 3420000,
      diasAtraso: 210,
      vencimentoOriginal: '2026-05-02',
      composicao: {
        principalCentavos: 2900000,
        multaCentavos: 58000,
        jurosMoraCentavos: 290000,
        encargosCentavos: 172000
      }
    }
  ];

  /** Acordo ja fechado antes desta jornada, para a tela de acompanhamento. */
  var ACORDOS_INICIAIS = [
    {
      acordoId: 'ACD-2026-0417',
      dividaId: 'div-000',
      contrato: '2210-8',
      produto: 'Giro facil',
      qtdParcelas: 6,
      percentualDesconto: 25,
      valorTotalAcordoCentavos: 720000,
      criadoEm: '2026-09-28T14:12:00-03:00',
      parcelas: [
        { numero: 1, vencimento: '2026-10-05', valorCentavos: 120000, situacao: 'PAGA' },
        { numero: 2, vencimento: '2026-11-05', valorCentavos: 120000, situacao: 'VENCIDA' },
        { numero: 3, vencimento: '2026-12-05', valorCentavos: 120000, situacao: 'A_VENCER' },
        { numero: 4, vencimento: '2027-01-05', valorCentavos: 120000, situacao: 'A_VENCER' },
        { numero: 5, vencimento: '2027-02-05', valorCentavos: 120000, situacao: 'A_VENCER' },
        { numero: 6, vencimento: '2027-03-05', valorCentavos: 120000, situacao: 'A_VENCER' }
      ]
    }
  ];

  var ROTULO_SITUACAO = {
    PAGA: 'Paga',
    A_VENCER: 'A vencer',
    VENCIDA: 'Em aberto'
  };

  var CLASSE_SITUACAO = {
    PAGA: 'etiqueta--boa',
    A_VENCER: 'etiqueta--neutra',
    VENCIDA: 'etiqueta--aberta'
  };

  function listarDividas() {
    return DIVIDAS.map(function (divida) {
      return JSON.parse(JSON.stringify(divida));
    });
  }

  function buscarDivida(id) {
    var encontrada = DIVIDAS.filter(function (divida) {
      return divida.id === id;
    })[0];
    return encontrada ? JSON.parse(JSON.stringify(encontrada)) : null;
  }

  var api = {
    EMPRESA: EMPRESA,
    ROTULO_SITUACAO: ROTULO_SITUACAO,
    CLASSE_SITUACAO: CLASSE_SITUACAO,
    ACORDOS_INICIAIS: ACORDOS_INICIAIS,
    listarDividas: listarDividas,
    buscarDivida: buscarDivida
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    raiz.Mock = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
