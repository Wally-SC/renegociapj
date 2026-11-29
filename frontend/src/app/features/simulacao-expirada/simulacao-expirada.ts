/** Tela do 410 SIMULACAO_EXPIRADA: devolve a pessoa para a simulacao. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-simulacao-expirada',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="tela-central" id="conteudo">
      <div class="tela-central__caixa pilha">
        <div class="card pilha" role="alert">
          <span class="card__rotulo">SIMULACAO_EXPIRADA</span>
          <h1>Esta proposta passou da validade</h1>
          <p>
            As condições de uma simulação valem por 30 minutos, porque desconto e saldo mudam com o
            tempo. Nada foi registrado no seu nome.
          </p>
          <p>Vamos refazer: leva menos de um minuto e os valores voltam atualizados.</p>

          <a class="botao botao--primario botao--bloco" [routerLink]="rotaRefazer">
            Simular de novo
          </a>
          <a class="botao botao--texto" routerLink="/contratos">Voltar aos contratos</a>
        </div>
      </div>
    </main>
  `,
})
export class SimulacaoExpirada {
  private readonly rota = inject(ActivatedRoute);

  protected readonly rotaRefazer: readonly string[] = (() => {
    const dividaId = this.rota.snapshot.queryParamMap.get('divida');
    return dividaId ? ['/simulacao', dividaId] : ['/contratos'];
  })();
}
