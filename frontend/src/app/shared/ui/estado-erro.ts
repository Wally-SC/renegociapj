/** Estado de erro: mensagem do envelope da API e botao de tentar novamente. */
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import type { ErroApi } from '../../core/modelos';

@Component({
  selector: 'app-estado-erro',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="estado" role="alert">
      <h2 class="estado__titulo">Algo falhou no caminho</h2>
      <p class="estado__texto">{{ erro().mensagem }}</p>
      <button class="botao botao--secundario" type="button" (click)="tentarNovamente.emit()">
        Tentar novamente
      </button>
    </div>
  `,
})
export class EstadoErro {
  readonly erro = input.required<ErroApi>();
  readonly tentarNovamente = output<void>();
}
