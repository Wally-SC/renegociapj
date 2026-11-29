import type { Routes } from '@angular/router';

import { Proposta } from './proposta';

export const rotas: Routes = [
  {
    path: ':simulacaoId/:qtdParcelas',
    component: Proposta,
    title: 'Sua proposta — RenegociaPJ',
    data: { etapa: 'proposta' },
  },
];
