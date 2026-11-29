/**
 * Backend simulado da Etapa 2.
 *
 * Nao e um service que devolve array: e um HttpInterceptor que responde HTTP
 * de verdade, com os status e o envelope de erro de docs/api.md. Assim o
 * AuthGuard, a injecao do Bearer e o tratamento de 401 realmente executam.
 *
 * Na Etapa 3 basta remover este provider e apontar a base para a Function URL.
 */
import type { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { delay, type Observable, of, throwError } from 'rxjs';

import { montarOpcoes, parcelasDaOpcao } from '../dinheiro';
import { cnpjEhValido, codigoEhValido, paraIso, somarDiasUteis, somarMeses } from '../formato';
import type { Acordo, CodigoErro, Divida, ErroApi, Parcela, Simulacao } from '../modelos';
import { BASE_API } from '../config';
import * as armazem from './armazem';
import { ACORDOS_INICIAIS, DIVIDAS, EMPRESA } from './dados';
import { cnpjDoToken, emitirToken, VALIDADE_TOKEN_SEGUNDOS } from './token';

/** Latencia artificial, para os estados de carregamento existirem de verdade. */
const ATRASO_MS = 600;

const MENSAGENS: Readonly<Record<CodigoErro, string>> = {
  PAYLOAD_INVALIDO: 'Faltou alguma informação no pedido. Tente novamente.',
  CNPJ_INVALIDO: 'Confira o CNPJ: ele precisa ter 14 dígitos válidos.',
  CODIGO_INVALIDO: 'O código de acesso tem 6 dígitos.',
  PRAZO_INVALIDO: 'Este prazo não está entre as opções da simulação.',
  IDEMPOTENCY_KEY_AUSENTE: 'Pedido sem chave de idempotência.',
  TOKEN_AUSENTE: 'Entre novamente para continuar.',
  TOKEN_INVALIDO: 'Sua sessão expirou. Entre novamente para continuar.',
  CNPJ_NAO_AUTORIZADO: 'Este CNPJ não está disponível nesta sessão.',
  DIVIDA_NAO_ENCONTRADA: 'Não encontramos este contrato.',
  SIMULACAO_NAO_ENCONTRADA: 'Não encontramos esta simulação.',
  ACORDO_JA_EXISTE: 'Este contrato já tem um acordo em andamento.',
  SIMULACAO_EXPIRADA: 'Esta simulação expirou. Faça uma nova simulação para continuar.',
  SEM_OPCOES_DISPONIVEIS: 'Não há condições automáticas para este valor.',
  ERRO_INTERNO: 'Algo falhou do nosso lado. Tente novamente em alguns instantes.',
};

function ok<T>(corpo: T, status = 200): Observable<HttpResponse<T>> {
  return of(new HttpResponse({ status, body: corpo })).pipe(delay(ATRASO_MS));
}

function falhar(status: number, codigo: CodigoErro): Observable<never> {
  const erro: ErroApi = { codigo, mensagem: MENSAGENS[codigo] };
  return throwError(() => new HttpErrorResponse({ status, statusText: codigo, error: erro })).pipe(
    delay(ATRASO_MS),
  );
}

function identificador(prefixo: string): string {
  return `${prefixo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`.toUpperCase();
}

function autenticar(req: HttpRequest<unknown>): string | null {
  const cabecalho = req.headers.get('Authorization');
  if (!cabecalho?.startsWith('Bearer ')) {
    return null;
  }
  return cnpjDoToken(cabecalho.slice('Bearer '.length));
}

function calendario(parcelas: readonly number[]): Parcela[] {
  const primeira = paraIso(somarDiasUteis(new Date(), 5));

  return parcelas.map((valorCentavos, indice) => ({
    numero: indice + 1,
    vencimento: indice === 0 ? primeira : somarMeses(primeira, indice),
    valorCentavos,
    situacao: 'A_VENCER' as const,
  }));
}

/* ------------------------------------------------------------------ */
/* rotas                                                               */
/* ------------------------------------------------------------------ */

function postAuthToken(req: HttpRequest<unknown>): Observable<HttpResponse<unknown>> {
  const corpo = req.body as { cnpj?: unknown; codigo?: unknown } | null;

  if (!corpo || typeof corpo.cnpj !== 'string' || typeof corpo.codigo !== 'string') {
    return falhar(400, 'PAYLOAD_INVALIDO');
  }
  if (!cnpjEhValido(corpo.cnpj)) {
    return falhar(400, 'CNPJ_INVALIDO');
  }
  if (!codigoEhValido(corpo.codigo)) {
    return falhar(400, 'CODIGO_INVALIDO');
  }

  const cnpj = corpo.cnpj.replace(/\D+/g, '');

  return ok({
    tokenTipo: 'Bearer' as const,
    accessToken: emitirToken(cnpj),
    expiraEmSegundos: VALIDADE_TOKEN_SEGUNDOS,
    empresa: { cnpj, razaoSocial: cnpj === EMPRESA.cnpj ? EMPRESA.razaoSocial : 'Empresa demo' },
  });
}

function getDividas(cnpjRota: string, cnpjToken: string): Observable<HttpResponse<unknown>> {
  if (cnpjRota !== cnpjToken) {
    return falhar(403, 'CNPJ_NAO_AUTORIZADO');
  }

  /* A lista nao traz a composicao: ela e o conteudo de GET /dividas/{id}. */
  const comAcordo = new Set(armazem.listarAcordos().map((acordo) => acordo.dividaId));
  const emAberto: Divida[] = DIVIDAS.filter((divida) => !comAcordo.has(divida.id)).map(
    (divida) => ({
      id: divida.id,
      contrato: divida.contrato,
      produto: divida.produto,
      valorTotalCentavos: divida.valorTotalCentavos,
      diasAtraso: divida.diasAtraso,
      vencimentoOriginal: divida.vencimentoOriginal,
      prazoMaximo: divida.prazoMaximo,
    }),
  );

  return ok({ cnpj: cnpjRota, dividas: emAberto });
}

function getDivida(dividaId: string, cnpjToken: string): Observable<HttpResponse<unknown>> {
  if (cnpjToken !== EMPRESA.cnpj) {
    return falhar(403, 'CNPJ_NAO_AUTORIZADO');
  }

  const divida = DIVIDAS.find((item) => item.id === dividaId);
  return divida ? ok(divida) : falhar(404, 'DIVIDA_NAO_ENCONTRADA');
}

function postSimulacoes(req: HttpRequest<unknown>): Observable<HttpResponse<unknown>> {
  const corpo = req.body as { dividaId?: unknown } | null;
  if (!corpo || typeof corpo.dividaId !== 'string') {
    return falhar(400, 'PAYLOAD_INVALIDO');
  }

  const divida = DIVIDAS.find((item) => item.id === corpo.dividaId);
  if (!divida) {
    return falhar(404, 'DIVIDA_NAO_ENCONTRADA');
  }

  const opcoes = montarOpcoes(divida.valorTotalCentavos, divida.diasAtraso);
  if (opcoes.length === 0) {
    return falhar(422, 'SEM_OPCOES_DISPONIVEIS');
  }

  const agora = Date.now();
  const simulacao: Simulacao = {
    simulacaoId: identificador('SIM'),
    dividaId: divida.id,
    contrato: divida.contrato,
    produto: divida.produto,
    valorTotalCentavos: divida.valorTotalCentavos,
    diasAtraso: divida.diasAtraso,
    prazoMaximo: divida.prazoMaximo,
    criadaEm: new Date(agora).toISOString(),
    expiraEm: new Date(agora + armazem.TTL_SIMULACAO_MS).toISOString(),
    opcoes,
  };

  armazem.salvarSimulacao(simulacao);
  return ok(simulacao, 201);
}

function getSimulacao(simulacaoId: string): Observable<HttpResponse<unknown>> {
  const simulacao = armazem.buscarSimulacao(simulacaoId);
  if (!simulacao) {
    return falhar(404, 'SIMULACAO_NAO_ENCONTRADA');
  }
  if (Date.parse(simulacao.expiraEm) < Date.now()) {
    return falhar(410, 'SIMULACAO_EXPIRADA');
  }
  return ok(simulacao);
}

function postAcordos(req: HttpRequest<unknown>): Observable<HttpResponse<unknown>> {
  const chave = req.headers.get('Idempotency-Key');
  if (!chave) {
    return falhar(400, 'IDEMPOTENCY_KEY_AUSENTE');
  }

  /* Mesma chave: devolve o acordo que ja existe, nunca cria um segundo. */
  const jaCriado = armazem.acordoDaChave(chave);
  if (jaCriado) {
    const acordo = armazem.acordoPorId(jaCriado);
    if (acordo) {
      return ok(acordo);
    }
  }

  const corpo = req.body as { simulacaoId?: unknown; qtdParcelas?: unknown } | null;
  if (!corpo || typeof corpo.simulacaoId !== 'string' || typeof corpo.qtdParcelas !== 'number') {
    return falhar(400, 'PAYLOAD_INVALIDO');
  }

  const simulacao = armazem.buscarSimulacao(corpo.simulacaoId);
  if (!simulacao) {
    return falhar(404, 'SIMULACAO_NAO_ENCONTRADA');
  }
  if (Date.parse(simulacao.expiraEm) < Date.now()) {
    return falhar(410, 'SIMULACAO_EXPIRADA');
  }

  /* Regra 5: o prazo da tela nunca e aceito direto. */
  const opcao = simulacao.opcoes.find((item) => item.qtdParcelas === corpo.qtdParcelas);
  if (!opcao) {
    return falhar(400, 'PRAZO_INVALIDO');
  }

  if (armazem.acordoDaDivida(simulacao.dividaId)) {
    return falhar(409, 'ACORDO_JA_EXISTE');
  }

  const acordo: Acordo = {
    acordoId: identificador('ACD'),
    dividaId: simulacao.dividaId,
    contrato: simulacao.contrato,
    produto: simulacao.produto,
    qtdParcelas: opcao.qtdParcelas,
    percentualDesconto: opcao.percentualDesconto,
    valorTotalAcordoCentavos: opcao.totalComDescontoCentavos,
    criadoEm: new Date().toISOString(),
    parcelas: calendario(parcelasDaOpcao(opcao)),
  };

  armazem.salvarAcordo(acordo);
  armazem.registrarChave(chave, acordo.acordoId);

  return ok(acordo, 201);
}

function getAcordos(cnpjRota: string, cnpjToken: string): Observable<HttpResponse<unknown>> {
  if (cnpjRota !== cnpjToken) {
    return falhar(403, 'CNPJ_NAO_AUTORIZADO');
  }
  return ok({ cnpj: cnpjRota, acordos: [...armazem.listarAcordos(), ...ACORDOS_INICIAIS] });
}

/* ------------------------------------------------------------------ */
/* roteamento por path, como a Function URL fara                       */
/* ------------------------------------------------------------------ */

export const mockBackendInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(BASE_API)) {
    return next(req);
  }

  const caminho = req.url.slice(BASE_API.length).split('?')[0];
  const partes = caminho.split('/').filter((parte) => parte.length > 0);

  if (req.method === 'POST' && caminho === '/auth/token') {
    return postAuthToken(req);
  }

  const cnpjToken = autenticar(req);
  if (!req.headers.has('Authorization')) {
    return falhar(401, 'TOKEN_AUSENTE');
  }
  if (!cnpjToken) {
    return falhar(401, 'TOKEN_INVALIDO');
  }

  if (req.method === 'GET' && partes[0] === 'empresas' && partes[2] === 'dividas') {
    return getDividas(partes[1], cnpjToken);
  }
  if (req.method === 'GET' && partes[0] === 'empresas' && partes[2] === 'acordos') {
    return getAcordos(partes[1], cnpjToken);
  }
  if (req.method === 'GET' && partes[0] === 'dividas' && partes.length === 2) {
    return getDivida(partes[1], cnpjToken);
  }
  if (req.method === 'POST' && caminho === '/simulacoes') {
    return postSimulacoes(req);
  }
  if (req.method === 'GET' && partes[0] === 'simulacoes' && partes.length === 2) {
    return getSimulacao(partes[1]);
  }
  if (req.method === 'POST' && caminho === '/acordos') {
    return postAcordos(req);
  }

  return falhar(404, 'DIVIDA_NAO_ENCONTRADA');
};
