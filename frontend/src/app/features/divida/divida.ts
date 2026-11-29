/** Abertura do saldo de um contrato: principal, multa, juros e encargos. */
import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { RenegociacaoService } from '../../core/api/renegociacao.service';
import { criarCarga, executar } from '../../core/carga';
import { formatarData } from '../../core/formato';
import type { DividaDetalhada } from '../../core/modelos';
import { CentavosPipe } from '../../shared/pipes/centavos.pipe';
import { Esqueleto } from '../../shared/ui/esqueleto';
import { EstadoErro } from '../../shared/ui/estado-erro';

@Component({
  selector: 'app-divida-detalhe',
  imports: [RouterLink, CentavosPipe, Esqueleto, EstadoErro],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './divida.html',
})
export class DividaDetalhe {
  /** Vem da rota por withComponentInputBinding do provideRouter. */
  readonly dividaId = input.required<string>();

  private readonly api = inject(RenegociacaoService);
  protected readonly carga = criarCarga<DividaDetalhada>();

  constructor() {
    /* O id chega pelo withComponentInputBinding; o effect refaz a busca se mudar. */
    effect(() => {
      this.dividaId();
      this.carregar();
    });
  }

  protected carregar(): void {
    executar(this.api.buscarDivida(this.dividaId()), this.carga);
  }

  protected data(iso: string): string {
    return formatarData(iso);
  }
}
