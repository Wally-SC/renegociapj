/** Etapa 4 da jornada: acompanhar os acordos e a situacao das parcelas. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { RenegociacaoService } from '../../core/api/renegociacao.service';
import { criarCarga, executar } from '../../core/carga';
import { formatarData } from '../../core/formato';
import { CLASSE_SITUACAO, ROTULO_SITUACAO } from '../../core/mock/dados';
import type { Acordo, Parcela, SituacaoParcela } from '../../core/modelos';
import { CentavosPipe } from '../../shared/pipes/centavos.pipe';
import { Esqueleto } from '../../shared/ui/esqueleto';
import { EstadoErro } from '../../shared/ui/estado-erro';
import { EstadoVazio } from '../../shared/ui/estado-vazio';

@Component({
  selector: 'app-acordos',
  imports: [CentavosPipe, Esqueleto, EstadoErro, EstadoVazio],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './acordos.html',
})
export class Acordos {
  private readonly api = inject(RenegociacaoService);
  private readonly rota = inject(ActivatedRoute);

  protected readonly carga = criarCarga<readonly Acordo[]>();
  protected readonly novo = this.rota.snapshot.queryParamMap.get('novo');

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    executar(this.api.listarAcordos(), this.carga, {
      estaVazio: (acordos) => acordos.length === 0,
    });
  }

  protected pagas(acordo: Acordo): number {
    return acordo.parcelas.filter((parcela) => parcela.situacao === 'PAGA').length;
  }

  protected rotulo(situacao: SituacaoParcela): string {
    return ROTULO_SITUACAO[situacao] ?? situacao;
  }

  protected classe(situacao: SituacaoParcela): string {
    return CLASSE_SITUACAO[situacao] ?? 'etiqueta--neutra';
  }

  protected data(parcela: Parcela): string {
    return formatarData(parcela.vencimento);
  }
}
