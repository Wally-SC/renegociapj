/**
 * Etapa 3 da jornada: conferir e aceitar.
 *
 * O 410 da simulacao expirada nao vira estado de erro: leva para a tela
 * propria, que devolve a pessoa para a simulacao do mesmo contrato.
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { RenegociacaoService } from '../../core/api/renegociacao.service';
import { criarCarga, executar } from '../../core/carga';
import { parcelasDaOpcao, somar } from '../../core/dinheiro';
import { ehCodigo, paraErroApi } from '../../core/http/erro-api';
import type { ErroApi, OpcaoParcelamento, Simulacao } from '../../core/modelos';
import { CentavosPipe } from '../../shared/pipes/centavos.pipe';
import { Esqueleto } from '../../shared/ui/esqueleto';
import { EstadoErro } from '../../shared/ui/estado-erro';

@Component({
  selector: 'app-proposta',
  imports: [RouterLink, CentavosPipe, Esqueleto, EstadoErro],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './proposta.html',
})
export class Proposta {
  readonly simulacaoId = input.required<string>();
  readonly qtdParcelas = input.required<string>();

  private readonly api = inject(RenegociacaoService);
  private readonly router = inject(Router);

  protected readonly carga = criarCarga<Simulacao>();
  protected readonly aceito = signal(false);
  protected readonly erroAceite = signal<string>('');
  protected readonly fechando = signal(false);
  protected readonly erroFechamento = signal<ErroApi | null>(null);

  protected readonly prazo = computed(() => Number.parseInt(this.qtdParcelas(), 10));

  protected readonly opcao = computed<OpcaoParcelamento | null>(() => {
    const simulacao = this.carga.dados();
    if (!simulacao) {
      return null;
    }
    return simulacao.opcoes.find((item) => item.qtdParcelas === this.prazo()) ?? null;
  });

  /** Reconstruida dos dois valores que a API devolveu, nao recalculada. */
  protected readonly parcelas = computed(() => {
    const opcao = this.opcao();
    return opcao ? parcelasDaOpcao(opcao) : [];
  });

  protected readonly somaParcelas = computed(() => somar(this.parcelas()));

  constructor() {
    effect(() => {
      this.simulacaoId();
      this.carregar();
    });
  }

  protected carregar(): void {
    executar(this.api.buscarSimulacao(this.simulacaoId()), this.carga, {
      aoFalhar: (erro) => this.desviarSeExpirada(erro),
    });
  }

  /**
   * `submit` nativo, nao `ngSubmit`: este componente nao usa FormsModule, e
   * sem a diretiva NgForm no <form> o evento ngSubmit nunca dispararia.
   */
  protected fechar(simulacao: Simulacao, evento: Event): void {
    evento.preventDefault();

    if (!this.aceito()) {
      this.erroAceite.set('Marque o aceite para seguir.');
      return;
    }

    this.erroAceite.set('');
    this.erroFechamento.set(null);
    this.fechando.set(true);

    this.api.fecharAcordo(simulacao.simulacaoId, this.prazo()).subscribe({
      next: (acordo) => {
        void this.router.navigate(['/acordos'], { queryParams: { novo: acordo.acordoId } });
      },
      error: (erro: unknown) => {
        this.fechando.set(false);
        if (this.desviarSeExpirada(erro)) {
          return;
        }
        this.erroFechamento.set(paraErroApi(erro));
      },
    });
  }

  private desviarSeExpirada(erro: unknown): boolean {
    if (!ehCodigo(erro, 'SIMULACAO_EXPIRADA')) {
      return false;
    }

    const dividaId = this.carga.dados()?.dividaId ?? null;
    void this.router.navigate(['/simulacao-expirada'], {
      queryParams: dividaId ? { divida: dividaId } : {},
    });
    return true;
  }
}
