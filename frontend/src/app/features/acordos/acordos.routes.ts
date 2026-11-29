import type { Routes } from '@angular/router';

import { Acordos } from './acordos';

export const rotas: Routes = [
  {
    path: '',
    component: Acordos,
    title: 'Seus acordos — RenegociaPJ',
    data: { etapa: 'acordos' },
  },
];
