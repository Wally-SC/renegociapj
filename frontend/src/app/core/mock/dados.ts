/**
 * Dados ficticios do backend simulado.
 *
 * Nada aqui vem de base real. Os valores existem para exercitar as regras:
 *  - div-002 tem diasAtraso > 360, entao o prazo maximo cai para 12x;
 *  - div-003 e pequena, entao a parcela minima de R$ 100,00 derruba o 24x.
 */
import type { Acordo, DividaDetalhada, Empresa } from '../modelos';

export const EMPRESA: Empresa = {
  cnpj: '12345678000195',
  razaoSocial: 'Marmoraria Vale Verde LTDA',
};

export const DIVIDAS: readonly DividaDetalhada[] = [
  {
    id: 'div-001',
    contrato: '4471-9',
    produto: 'Capital de giro',
    valorTotalCentavos: 1_245_000,
    diasAtraso: 95,
    vencimentoOriginal: '2026-08-25',
    prazoMaximo: 24,
    composicao: {
      principalCentavos: 1_050_000,
      multaCentavos: 21_000,
      jurosMoraCentavos: 63_000,
      encargosCentavos: 111_000,
    },
  },
  {
    id: 'div-002',
    contrato: '7788-2',
    produto: 'Antecipação de recebíveis',
    valorTotalCentavos: 890_000,
    diasAtraso: 412,
    vencimentoOriginal: '2025-10-12',
    prazoMaximo: 12,
    composicao: {
      principalCentavos: 700_000,
      multaCentavos: 14_000,
      jurosMoraCentavos: 98_000,
      encargosCentavos: 78_000,
    },
  },
  {
    id: 'div-003',
    contrato: '3310-5',
    produto: 'Cartão empresarial',
    valorTotalCentavos: 180_000,
    diasAtraso: 40,
    vencimentoOriginal: '2026-10-19',
    prazoMaximo: 24,
    composicao: {
      principalCentavos: 160_000,
      multaCentavos: 3_200,
      jurosMoraCentavos: 6_400,
      encargosCentavos: 10_400,
    },
  },
  {
    id: 'div-004',
    contrato: '9052-7',
    produto: 'Conta garantida',
    valorTotalCentavos: 3_420_000,
    diasAtraso: 210,
    vencimentoOriginal: '2026-05-02',
    prazoMaximo: 24,
    composicao: {
      principalCentavos: 2_900_000,
      multaCentavos: 58_000,
      jurosMoraCentavos: 290_000,
      encargosCentavos: 172_000,
    },
  },
];

/** Acordo fechado antes desta jornada, para a tela de acompanhamento. */
export const ACORDOS_INICIAIS: readonly Acordo[] = [
  {
    acordoId: 'ACD-2026-0417',
    dividaId: 'div-000',
    contrato: '2210-8',
    produto: 'Giro fácil',
    qtdParcelas: 6,
    percentualDesconto: 25,
    valorTotalAcordoCentavos: 720_000,
    criadoEm: '2026-09-28T14:12:00-03:00',
    parcelas: [
      { numero: 1, vencimento: '2026-10-05', valorCentavos: 120_000, situacao: 'PAGA' },
      { numero: 2, vencimento: '2026-11-05', valorCentavos: 120_000, situacao: 'VENCIDA' },
      { numero: 3, vencimento: '2026-12-05', valorCentavos: 120_000, situacao: 'A_VENCER' },
      { numero: 4, vencimento: '2027-01-05', valorCentavos: 120_000, situacao: 'A_VENCER' },
      { numero: 5, vencimento: '2027-02-05', valorCentavos: 120_000, situacao: 'A_VENCER' },
      { numero: 6, vencimento: '2027-03-05', valorCentavos: 120_000, situacao: 'A_VENCER' },
    ],
  },
];

export const ROTULO_SITUACAO: Readonly<Record<string, string>> = {
  PAGA: 'Paga',
  A_VENCER: 'A vencer',
  VENCIDA: 'Em aberto',
};

export const CLASSE_SITUACAO: Readonly<Record<string, string>> = {
  PAGA: 'etiqueta--boa',
  A_VENCER: 'etiqueta--neutra',
  VENCIDA: 'etiqueta--aberta',
};
