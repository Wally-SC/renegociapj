/**
 * Sessao da empresa: guarda o JWT, expoe o CNPJ autenticado por signal e
 * sobrevive a um F5 pelo sessionStorage.
 */
import { computed, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { type Observable, tap } from 'rxjs';

import { BASE_API } from '../config';
import type { Empresa, RespostaToken } from '../modelos';

const CHAVE_SESSAO = 'renegociapj.sessao';

interface SessaoGravada {
  readonly accessToken: string;
  readonly empresa: Empresa;
}

function lerSessao(): SessaoGravada | null {
  try {
    const bruto = sessionStorage.getItem(CHAVE_SESSAO);
    return bruto ? (JSON.parse(bruto) as SessaoGravada) : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly sessao = signal<SessaoGravada | null>(lerSessao());

  readonly empresa = computed(() => this.sessao()?.empresa ?? null);
  readonly cnpj = computed(() => this.sessao()?.empresa.cnpj ?? null);
  readonly autenticado = computed(() => this.sessao() !== null);

  /** O interceptor de token le daqui; nao e signal para nao criar dependencia. */
  get token(): string | null {
    return this.sessao()?.accessToken ?? null;
  }

  entrar(cnpj: string, codigo: string): Observable<RespostaToken> {
    return this.http
      .post<RespostaToken>(`${BASE_API}/auth/token`, { cnpj, codigo })
      .pipe(tap((resposta) => this.abrirSessao(resposta)));
  }

  sair(): void {
    this.sessao.set(null);
    try {
      sessionStorage.removeItem(CHAVE_SESSAO);
    } catch {
      /* nada a fazer */
    }
  }

  private abrirSessao(resposta: RespostaToken): void {
    const sessao: SessaoGravada = {
      accessToken: resposta.accessToken,
      empresa: resposta.empresa,
    };

    this.sessao.set(sessao);
    try {
      sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    } catch {
      /* sessionStorage indisponivel: a sessao vive so em memoria. */
    }
  }
}
