import type { Routes } from '@angular/router';

import { Simulacao } from './simulacao';

export const rotas: Routes = [
  {
    path: ':dividaId',
    component: Simulacao,
    title: 'Simular condições — RenegociaPJ',
    data: { etapa: 'simulacao' },
  },
];
