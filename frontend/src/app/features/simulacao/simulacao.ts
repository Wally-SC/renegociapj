/**
 * Etapa 2 da jornada: escolher o prazo.
 *
 * As opcoes vem prontas de POST /simulacoes — a tela nao recalcula desconto
 * nem parcela. Quem decide o que e oferecido e o backend (regra 5).
 */
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { RenegociacaoService } from '../../core/api/renegociacao.service';
import { criarCarga, executar } from '../../core/carga';
import { ehCodigo } from '../../core/http/erro-api';
import type { Simulacao as SimulacaoApi } from '../../core/modelos';
import { CentavosPipe } from '../../shared/pipes/centavos.pipe';
import { Esqueleto } from '../../shared/ui/esqueleto';
import { EstadoErro } from '../../shared/ui/estado-erro';
import { EstadoVazio } from '../../shared/ui/estado-vazio';

@Component({
  selector: 'app-simulacao',
  imports: [FormsModule, RouterLink, CentavosPipe, Esqueleto, EstadoErro, EstadoVazio],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './simulacao.html',
})
export class Simulacao {
  readonly dividaId = input.required<string>();

  private readonly api = inject(RenegociacaoService);
  private readonly router = inject(Router);

  protected readonly carga = criarCarga<SimulacaoApi>();
  protected readonly prazoEscolhido = signal<number | null>(null);

  constructor() {
    effect(() => {
      this.dividaId();
      this.carregar();
    });
  }

  protected carregar(): void {
    this.prazoEscolhido.set(null);

    executar(this.api.simular(this.dividaId()), this.carga, {
      /* 422 nao e falha: e a resposta de que nada alcanca a parcela minima. */
      aoFalhar: (erro) => {
        if (ehCodigo(erro, 'SEM_OPCOES_DISPONIVEIS')) {
          this.carga.estado.set({ tipo: 'vazio' });
          return true;
        }
        return false;
      },
    });
  }

  protected aoReceberSimulacao(simulacao: SimulacaoApi): number | null {
    return simulacao.opcoes[0]?.qtdParcelas ?? null;
  }

  protected continuar(simulacao: SimulacaoApi): void {
    const prazo = this.prazoEscolhido() ?? this.aoReceberSimulacao(simulacao);
    if (prazo === null) {
      return;
    }

    void this.router.navigate(['/proposta', simulacao.simulacaoId, prazo]);
  }
}
