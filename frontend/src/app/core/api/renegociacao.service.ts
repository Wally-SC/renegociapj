/**
 * Unico ponto de contato com a API. Os componentes nao conhecem URL nem
 * header: pedem dados aqui e renderizam o que volta.
 */
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { BASE_API } from '../config';
import type {
  Acordo,
  Divida,
  DividaDetalhada,
  RespostaAcordos,
  RespostaDividas,
  Simulacao,
} from '../modelos';

@Injectable({ providedIn: 'root' })
export class RenegociacaoService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  listarDividas(): Observable<readonly Divida[]> {
    return this.http
      .get<RespostaDividas>(`${BASE_API}/empresas/${this.cnpjAtual()}/dividas`)
      .pipe(map((resposta) => resposta.dividas));
  }

  buscarDivida(dividaId: string): Observable<DividaDetalhada> {
    return this.http.get<DividaDetalhada>(`${BASE_API}/dividas/${dividaId}`);
  }

  simular(dividaId: string): Observable<Simulacao> {
    return this.http.post<Simulacao>(`${BASE_API}/simulacoes`, { dividaId });
  }

  buscarSimulacao(simulacaoId: string): Observable<Simulacao> {
    return this.http.get<Simulacao>(`${BASE_API}/simulacoes/${simulacaoId}`);
  }

  /**
   * A chave de idempotencia nasce da simulacao e do prazo: reenviar o mesmo
   * aceite reaproveita o acordo em vez de criar um segundo.
   */
  fecharAcordo(simulacaoId: string, qtdParcelas: number): Observable<Acordo> {
    const cabecalhos = new HttpHeaders({ 'Idempotency-Key': `${simulacaoId}:${qtdParcelas}` });

    return this.http.post<Acordo>(
      `${BASE_API}/acordos`,
      { simulacaoId, qtdParcelas },
      { headers: cabecalhos },
    );
  }

  listarAcordos(): Observable<readonly Acordo[]> {
    return this.http
      .get<RespostaAcordos>(`${BASE_API}/empresas/${this.cnpjAtual()}/acordos`)
      .pipe(map((resposta) => resposta.acordos));
  }

  private cnpjAtual(): string {
    return this.auth.cnpj() ?? '';
  }
}
