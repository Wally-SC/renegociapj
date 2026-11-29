/**
 * Liga um Observable da API a um signal de estado, para toda tela ter as tres
 * telas obrigatorias: carregando, vazio e erro com botao de tentar novamente.
 *
 * `criarCarga` devolve o estado ja desmembrado em signals derivados, porque
 * template nao estreita uniao discriminada: `dados()` e `erro()` chegam
 * tipados no HTML sem @if aninhado.
 */
import { computed, signal, type Signal, type WritableSignal } from '@angular/core';
import type { Observable } from 'rxjs';

import { paraErroApi } from './http/erro-api';
import type { ErroApi, EstadoCarga } from './modelos';

export interface Carga<T> {
  readonly estado: WritableSignal<EstadoCarga<T>>;
  readonly carregando: Signal<boolean>;
  readonly vazio: Signal<boolean>;
  readonly erro: Signal<ErroApi | null>;
  readonly dados: Signal<T | null>;
}

export function criarCarga<T>(): Carga<T> {
  const estado = signal<EstadoCarga<T>>({ tipo: 'carregando' });

  return {
    estado,
    carregando: computed(() => estado().tipo === 'carregando'),
    vazio: computed(() => estado().tipo === 'vazio'),
    erro: computed(() => {
      const atual = estado();
      return atual.tipo === 'erro' ? atual.erro : null;
    }),
    dados: computed(() => {
      const atual = estado();
      return atual.tipo === 'pronto' ? atual.dados : null;
    }),
  };
}

export interface OpcoesCarga<T> {
  /** Decide se a resposta, embora valida, deve cair no estado vazio. */
  readonly estaVazio?: (dados: T) => boolean;
  /** Chamado antes de montar o estado de erro; devolver true impede o estado. */
  readonly aoFalhar?: (erro: unknown) => boolean;
}

export function executar<T>(
  fonte: Observable<T>,
  carga: Carga<T>,
  opcoes: OpcoesCarga<T> = {},
): void {
  carga.estado.set({ tipo: 'carregando' });

  fonte.subscribe({
    next: (dados) => {
      carga.estado.set(opcoes.estaVazio?.(dados) ? { tipo: 'vazio' } : { tipo: 'pronto', dados });
    },
    error: (erro: unknown) => {
      if (opcoes.aoFalhar?.(erro)) {
        return;
      }
      carga.estado.set({ tipo: 'erro', erro: paraErroApi(erro) });
    },
  });
}
