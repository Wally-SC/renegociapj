/**
 * Tipos do contrato descrito em docs/api.md.
 * Todo dinheiro e inteiro em centavos — nunca number fracionado, nunca string.
 */

/** Envelope unico de erro da API. */
export interface ErroApi {
  readonly codigo: CodigoErro;
  readonly mensagem: string;
}

export type CodigoErro =
  | 'PAYLOAD_INVALIDO'
  | 'CNPJ_INVALIDO'
  | 'CODIGO_INVALIDO'
  | 'PRAZO_INVALIDO'
  | 'IDEMPOTENCY_KEY_AUSENTE'
  | 'TOKEN_AUSENTE'
  | 'TOKEN_INVALIDO'
  | 'CNPJ_NAO_AUTORIZADO'
  | 'DIVIDA_NAO_ENCONTRADA'
  | 'SIMULACAO_NAO_ENCONTRADA'
  | 'ACORDO_JA_EXISTE'
  | 'SIMULACAO_EXPIRADA'
  | 'SEM_OPCOES_DISPONIVEIS'
  | 'ERRO_INTERNO';

export interface Empresa {
  readonly cnpj: string;
  readonly razaoSocial: string;
}

export interface RespostaToken {
  readonly tokenTipo: 'Bearer';
  readonly accessToken: string;
  readonly expiraEmSegundos: number;
  readonly empresa: Empresa;
}

export interface ComposicaoValor {
  readonly principalCentavos: number;
  readonly multaCentavos: number;
  readonly jurosMoraCentavos: number;
  readonly encargosCentavos: number;
}

export interface Divida {
  readonly id: string;
  readonly contrato: string;
  readonly produto: string;
  readonly valorTotalCentavos: number;
  readonly diasAtraso: number;
  readonly vencimentoOriginal: string;
  readonly prazoMaximo: number;
}

export interface DividaDetalhada extends Divida {
  readonly composicao: ComposicaoValor;
}

export interface RespostaDividas {
  readonly cnpj: string;
  readonly dividas: readonly Divida[];
}

/** Uma opcao de parcelamento devolvida por POST /simulacoes. */
export interface OpcaoParcelamento {
  readonly qtdParcelas: number;
  readonly percentualDesconto: number;
  readonly descontoCentavos: number;
  readonly totalComDescontoCentavos: number;
  readonly valorPrimeiraParcelaCentavos: number;
  readonly valorParcelaCentavos: number;
}

export interface Simulacao {
  readonly simulacaoId: string;
  readonly dividaId: string;
  readonly contrato: string;
  readonly produto: string;
  readonly valorTotalCentavos: number;
  readonly diasAtraso: number;
  readonly prazoMaximo: number;
  readonly criadaEm: string;
  readonly expiraEm: string;
  readonly opcoes: readonly OpcaoParcelamento[];
}

export type SituacaoParcela = 'A_VENCER' | 'PAGA' | 'VENCIDA';

export interface Parcela {
  readonly numero: number;
  readonly vencimento: string;
  readonly valorCentavos: number;
  readonly situacao: SituacaoParcela;
}

export interface Acordo {
  readonly acordoId: string;
  readonly dividaId: string;
  readonly contrato: string;
  readonly produto: string;
  readonly qtdParcelas: number;
  readonly percentualDesconto: number;
  readonly valorTotalAcordoCentavos: number;
  readonly criadoEm: string;
  readonly parcelas: readonly Parcela[];
}

export interface RespostaAcordos {
  readonly cnpj: string;
  readonly acordos: readonly Acordo[];
}

/** Estado de uma chamada na tela: as tres telas obrigatorias de cada requisicao. */
export type EstadoCarga<T> =
  | { readonly tipo: 'carregando' }
  | { readonly tipo: 'vazio' }
  | { readonly tipo: 'erro'; readonly erro: ErroApi }
  | { readonly tipo: 'pronto'; readonly dados: T };
