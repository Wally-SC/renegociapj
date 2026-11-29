import type { Routes } from '@angular/router';

import { Dividas } from './dividas';

export const rotas: Routes = [
  {
    path: '',
    component: Dividas,
    title: 'Contratos em aberto — RenegociaPJ',
    data: { etapa: 'dividas' },
  },
];
