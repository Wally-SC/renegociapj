/** Etapa 1 da jornada: contratos em aberto do CNPJ autenticado. */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { RenegociacaoService } from '../../core/api/renegociacao.service';
import { criarCarga, executar } from '../../core/carga';
import { formatarData } from '../../core/formato';
import type { Divida } from '../../core/modelos';
import { CentavosPipe } from '../../shared/pipes/centavos.pipe';
import { Esqueleto } from '../../shared/ui/esqueleto';
import { EstadoErro } from '../../shared/ui/estado-erro';
import { EstadoVazio } from '../../shared/ui/estado-vazio';

@Component({
  selector: 'app-dividas',
  imports: [RouterLink, CentavosPipe, Esqueleto, EstadoErro, EstadoVazio],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dividas.html',
})
export class Dividas {
  private readonly api = inject(RenegociacaoService);

  protected readonly carga = criarCarga<readonly Divida[]>();

  protected readonly total = computed(() =>
    (this.carga.dados() ?? []).reduce((soma, divida) => soma + divida.valorTotalCentavos, 0),
  );

  constructor() {
    this.carregar();
  }

  protected carregar(): void {
    executar(this.api.listarDividas(), this.carga, {
      estaVazio: (dividas) => dividas.length === 0,
    });
  }

  protected data(iso: string): string {
    return formatarData(iso);
  }
}
