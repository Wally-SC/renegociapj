/**
 * Skeleton no formato do conteudo que vai chegar — nunca um spinner no meio
 * da tela. `formato` escolhe entre a lista de contratos e o cartao.
 */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-esqueleto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div aria-hidden="true">
      @if (formato() === 'lista') {
        <ul class="lista-dividas">
          @for (item of itens(); track item) {
            <li class="esqueleto-divida">
              <div class="esqueleto esqueleto-linha esqueleto-linha--titulo"></div>
              <div class="esqueleto esqueleto-linha esqueleto-linha--valor"></div>
              <div class="esqueleto esqueleto-linha esqueleto-linha--meta"></div>
            </li>
          }
        </ul>
      } @else {
        <div class="card">
          <div class="esqueleto esqueleto-linha esqueleto-linha--titulo"></div>
          @for (item of itens(); track item) {
            <div
              class="esqueleto esqueleto-linha"
              [class.esqueleto-linha--curta]="item % 2 === 1"
            ></div>
          }
        </div>
      }
    </div>
    <p class="visualmente-oculto">Carregando informações.</p>
  `,
})
export class Esqueleto {
  readonly formato = input<'lista' | 'cartao'>('lista');
  readonly quantidade = input(3);
  protected readonly itens = computed(() =>
    Array.from({ length: this.quantidade() }, (_, indice) => indice),
  );
}
