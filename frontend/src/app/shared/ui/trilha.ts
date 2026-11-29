/** Trilha das 4 etapas da jornada, com a etapa atual marcada. */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export type ChaveEtapa = 'dividas' | 'simulacao' | 'proposta' | 'acordos';

interface Etapa {
  readonly chave: ChaveEtapa;
  readonly rotulo: string;
  readonly rota: string | null;
}

const ETAPAS: readonly Etapa[] = [
  { chave: 'dividas', rotulo: 'Consultar', rota: '/contratos' },
  { chave: 'simulacao', rotulo: 'Simular', rota: null },
  { chave: 'proposta', rotulo: 'Aceitar', rota: null },
  { chave: 'acordos', rotulo: 'Acompanhar', rota: '/acordos' },
];

@Component({
  selector: 'app-trilha',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="trilha" aria-label="Etapas da renegociação">
      <ol class="trilha__lista">
        @for (etapa of etapas(); track etapa.chave) {
          <li
            class="trilha__item"
            [class.trilha__item--concluida]="etapa.concluida"
            [attr.aria-current]="etapa.atual ? 'step' : null"
          >
            <span class="trilha__numero">{{ etapa.numero }}</span>
            @if (etapa.concluida && etapa.rota) {
              <a class="trilha__rotulo" [routerLink]="etapa.rota">{{ etapa.rotulo }}</a>
            } @else {
              <span class="trilha__rotulo">{{ etapa.rotulo }}</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
})
export class Trilha {
  readonly atual = input.required<ChaveEtapa>();

  protected readonly etapas = computed(() => {
    const indiceAtual = ETAPAS.findIndex((etapa) => etapa.chave === this.atual());

    return ETAPAS.map((etapa, indice) => ({
      ...etapa,
      numero: indice + 1,
      atual: indice === indiceAtual,
      concluida: indice < indiceAtual,
    }));
  });
}
