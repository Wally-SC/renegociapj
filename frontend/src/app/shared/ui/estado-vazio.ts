/** Estado vazio: explica por que nao ha itens e oferece o proximo passo. */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-estado-vazio',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="estado">
      <h2 class="estado__titulo">{{ titulo() }}</h2>
      <p class="estado__texto">{{ texto() }}</p>
      @if (acaoRotulo() && acaoRota()) {
        <a class="botao botao--secundario" [routerLink]="acaoRota()">{{ acaoRotulo() }}</a>
      }
    </div>
  `,
})
export class EstadoVazio {
  readonly titulo = input.required<string>();
  readonly texto = input.required<string>();
  readonly acaoRotulo = input<string | null>(null);
  readonly acaoRota = input<string | null>(null);
}
