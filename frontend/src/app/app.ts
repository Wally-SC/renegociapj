import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { Topo } from './shared/ui/topo';
import { Trilha, type ChaveEtapa } from './shared/ui/trilha';

const ETAPAS_VALIDAS: readonly ChaveEtapa[] = ['dividas', 'simulacao', 'proposta', 'acordos'];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Topo, Trilha],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  /** A etapa vem do `data` da rota ativa, entao a trilha mora so no shell. */
  private readonly dadosDaRota = toSignal(
    this.router.events.pipe(
      filter((evento) => evento instanceof NavigationEnd),
      map(() => this.folha().snapshot.data['etapa']),
    ),
    { initialValue: this.folha().snapshot.data['etapa'] as unknown },
  );

  protected readonly etapa = computed<ChaveEtapa | null>(() => {
    const valor = this.dadosDaRota();
    return typeof valor === 'string' && (ETAPAS_VALIDAS as readonly string[]).includes(valor)
      ? (valor as ChaveEtapa)
      : null;
  });

  private folha(): ActivatedRoute {
    let atual = this.rota;
    while (atual.firstChild) {
      atual = atual.firstChild;
    }
    return atual;
  }
}
