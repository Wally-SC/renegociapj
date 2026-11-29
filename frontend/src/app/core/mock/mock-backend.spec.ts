/**
 * Testes do backend simulado atravessando o HttpClient de verdade, com os
 * dois interceptors ligados. E aqui que as regras 4, 5 e 6 do projeto sao
 * exercidas ponta a ponta: idempotencia, prazo validado contra a simulacao
 * salva e 403 quando o CNPJ da rota nao e o do token.
 */
import {
  HttpClient,
  type HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { RenegociacaoService } from '../api/renegociacao.service';
import { AuthService } from '../auth/auth.service';
import { BASE_API } from '../config';
import { authInterceptor } from '../http/auth.interceptor';
import type { Acordo, ErroApi, Simulacao } from '../modelos';
import { limparTudo, buscarSimulacao, salvarSimulacao } from './armazem';
import { mockBackendInterceptor } from './mock-backend.interceptor';

const CNPJ = '12345678000195';
const CODIGO = '123456';
/** Maior que o atraso artificial do mock. */
const ESPERA = 1000;

describe('backend simulado', () => {
  let api: RenegociacaoService;
  let auth: AuthService;

  function entrar(): void {
    auth.entrar(CNPJ, CODIGO).subscribe();
    tick(ESPERA);
  }

  function capturar<T>(fonte: { subscribe: (o: unknown) => unknown }): {
    valor: T | null;
    erro: ErroApi | null;
    status: number | null;
  } {
    const resultado: { valor: T | null; erro: ErroApi | null; status: number | null } = {
      valor: null,
      erro: null,
      status: null,
    };

    fonte.subscribe({
      next: (dados: T) => (resultado.valor = dados),
      error: (falha: HttpErrorResponse) => {
        resultado.status = falha.status;
        resultado.erro = falha.error as ErroApi;
      },
    });
    tick(ESPERA);

    return resultado;
  }

  beforeEach(() => {
    sessionStorage.clear();
    limparTudo();

    TestBed.configureTestingModule({
      providers: [
        /* O authInterceptor navega para /entrar no 401: a rota precisa existir aqui. */
        provideRouter([{ path: 'entrar', children: [] }]),
        provideHttpClient(withInterceptors([authInterceptor, mockBackendInterceptor])),
      ],
    });

    api = TestBed.inject(RenegociacaoService);
    auth = TestBed.inject(AuthService);
  });

  describe('POST /auth/token', () => {
    it('devolve token e empresa para CNPJ e codigo validos', fakeAsync(() => {
      const resultado = capturar(auth.entrar(CNPJ, CODIGO));

      expect(resultado.erro).toBeNull();
      expect(auth.autenticado()).toBe(true);
      expect(auth.cnpj()).toBe(CNPJ);
    }));

    it('recusa CNPJ com digito verificador invalido', fakeAsync(() => {
      const resultado = capturar(auth.entrar('12345678000190', CODIGO));

      expect(resultado.status).toBe(400);
      expect(resultado.erro?.codigo).toBe('CNPJ_INVALIDO');
      expect(auth.autenticado()).toBe(false);
    }));

    it('recusa codigo fora do formato de 6 digitos', fakeAsync(() => {
      const resultado = capturar(auth.entrar(CNPJ, '12'));

      expect(resultado.status).toBe(400);
      expect(resultado.erro?.codigo).toBe('CODIGO_INVALIDO');
    }));
  });

  describe('autorizacao', () => {
    it('responde 401 TOKEN_AUSENTE sem sessao', fakeAsync(() => {
      const resultado = capturar(api.listarDividas());

      expect(resultado.status).toBe(401);
      expect(resultado.erro?.codigo).toBe('TOKEN_AUSENTE');
    }));

    it('responde 403 quando o CNPJ da rota nao e o do token', fakeAsync(() => {
      entrar();

      /* Chamada direta: o service sempre usa o CNPJ da sessao, e aqui o
         ponto e justamente pedir o de outra empresa. */
      const http = TestBed.inject(HttpClient);
      const resultado = capturar(http.get(`${BASE_API}/empresas/11222333000181/dividas`));

      expect(resultado.status).toBe(403);
      expect(resultado.erro?.codigo).toBe('CNPJ_NAO_AUTORIZADO');
    }));
  });

  describe('GET /empresas/{cnpj}/dividas', () => {
    it('lista os contratos em aberto do CNPJ autenticado', fakeAsync(() => {
      entrar();
      const resultado = capturar<readonly { id: string }[]>(api.listarDividas());

      expect(resultado.erro).toBeNull();
      expect(resultado.valor?.map((divida) => divida.id)).toEqual([
        'div-001',
        'div-002',
        'div-003',
        'div-004',
      ]);
    }));
  });

  describe('POST /simulacoes', () => {
    it('devolve as quatro opcoes de um contrato recente', fakeAsync(() => {
      entrar();
      const resultado = capturar<Simulacao>(api.simular('div-001'));

      expect(resultado.valor?.opcoes.map((opcao) => opcao.qtdParcelas)).toEqual([1, 6, 12, 24]);
    }));

    it('corta o 24x quando a parcela ficaria abaixo de R$ 100,00', fakeAsync(() => {
      entrar();
      const resultado = capturar<Simulacao>(api.simular('div-003'));

      expect(resultado.valor?.opcoes.map((opcao) => opcao.qtdParcelas)).toEqual([1, 6, 12]);
    }));

    it('corta o 24x quando o contrato passa de 360 dias em aberto', fakeAsync(() => {
      entrar();
      const resultado = capturar<Simulacao>(api.simular('div-002'));

      expect(resultado.valor?.opcoes.map((opcao) => opcao.qtdParcelas)).toEqual([1, 6, 12]);
    }));

    it('responde 404 para contrato inexistente', fakeAsync(() => {
      entrar();
      const resultado = capturar(api.simular('div-999'));

      expect(resultado.status).toBe(404);
      expect(resultado.erro?.codigo).toBe('DIVIDA_NAO_ENCONTRADA');
    }));
  });

  describe('POST /acordos', () => {
    function simular(dividaId: string): Simulacao {
      const resultado = capturar<Simulacao>(api.simular(dividaId));
      if (!resultado.valor) {
        throw new Error('a simulacao deveria ter sido criada');
      }
      return resultado.valor;
    }

    it('fecha o acordo com as parcelas somando o total', fakeAsync(() => {
      entrar();
      const simulacao = simular('div-001');

      const resultado = capturar<Acordo>(api.fecharAcordo(simulacao.simulacaoId, 12));
      const acordo = resultado.valor;

      expect(acordo?.qtdParcelas).toBe(12);
      expect(acordo?.parcelas).toHaveLength(12);
      expect(acordo?.parcelas.reduce((soma, parcela) => soma + parcela.valorCentavos, 0)).toBe(
        acordo?.valorTotalAcordoCentavos,
      );
      expect(acordo?.parcelas[0].valorCentavos).toBe(88_193);
    }));

    it('a mesma Idempotency-Key devolve o mesmo acordo, sem criar um segundo', fakeAsync(() => {
      entrar();
      const simulacao = simular('div-001');

      const primeiro = capturar<Acordo>(api.fecharAcordo(simulacao.simulacaoId, 6));
      const segundo = capturar<Acordo>(api.fecharAcordo(simulacao.simulacaoId, 6));

      expect(segundo.erro).toBeNull();
      expect(segundo.valor?.acordoId).toBe(primeiro.valor?.acordoId);

      const lista = capturar<readonly Acordo[]>(api.listarAcordos());
      const criados = (lista.valor ?? []).filter((acordo) => acordo.dividaId === 'div-001');
      expect(criados).toHaveLength(1);
    }));

    it('recusa prazo que nao esta entre as opcoes da simulacao', fakeAsync(() => {
      entrar();
      /* div-003 nao oferece 24x: o valor vindo da tela nao pode ser aceito. */
      const simulacao = simular('div-003');

      const resultado = capturar(api.fecharAcordo(simulacao.simulacaoId, 24));

      expect(resultado.status).toBe(400);
      expect(resultado.erro?.codigo).toBe('PRAZO_INVALIDO');
    }));

    it('responde 409 quando o contrato ja tem acordo', fakeAsync(() => {
      entrar();
      const primeira = simular('div-001');
      capturar(api.fecharAcordo(primeira.simulacaoId, 6));

      const segunda = simular('div-001');
      const resultado = capturar(api.fecharAcordo(segunda.simulacaoId, 12));

      expect(resultado.status).toBe(409);
      expect(resultado.erro?.codigo).toBe('ACORDO_JA_EXISTE');
    }));

    it('responde 410 quando a simulacao passou dos 30 minutos', fakeAsync(() => {
      entrar();
      const simulacao = simular('div-001');

      const salva = buscarSimulacao(simulacao.simulacaoId);
      if (!salva) {
        throw new Error('a simulacao deveria estar salva');
      }
      salvarSimulacao({ ...salva, expiraEm: new Date(Date.now() - 1000).toISOString() });

      const resultado = capturar(api.fecharAcordo(simulacao.simulacaoId, 12));

      expect(resultado.status).toBe(410);
      expect(resultado.erro?.codigo).toBe('SIMULACAO_EXPIRADA');
    }));
  });

  describe('GET /simulacoes/{id}', () => {
    it('responde 410 para simulacao expirada', fakeAsync(() => {
      entrar();
      const simulacao = capturar<Simulacao>(api.simular('div-004')).valor;
      if (!simulacao) {
        throw new Error('a simulacao deveria ter sido criada');
      }

      const salva = buscarSimulacao(simulacao.simulacaoId);
      if (!salva) {
        throw new Error('a simulacao deveria estar salva');
      }
      salvarSimulacao({ ...salva, expiraEm: new Date(Date.now() - 1).toISOString() });

      const resultado = capturar(api.buscarSimulacao(simulacao.simulacaoId));

      expect(resultado.status).toBe(410);
      expect(resultado.erro?.codigo).toBe('SIMULACAO_EXPIRADA');
    }));

    it('responde 404 para simulacao inexistente', fakeAsync(() => {
      entrar();
      const resultado = capturar(api.buscarSimulacao('SIM-NAO-EXISTE'));

      expect(resultado.status).toBe(404);
      expect(resultado.erro?.codigo).toBe('SIMULACAO_NAO_ENCONTRADA');
    }));
  });

  describe('envelope de erro', () => {
    it('toda falha traz codigo e mensagem', fakeAsync(() => {
      const resultado = capturar(api.listarDividas());

      expect(typeof resultado.erro?.codigo).toBe('string');
      expect(typeof resultado.erro?.mensagem).toBe('string');
      expect(resultado.erro?.mensagem.length).toBeGreaterThan(0);
    }));
  });
});
