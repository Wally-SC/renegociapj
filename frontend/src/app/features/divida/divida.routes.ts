import type { Routes } from '@angular/router';

import { DividaDetalhe } from './divida';

export const rotas: Routes = [
  {
    path: ':dividaId',
    component: DividaDetalhe,
    title: 'Composição do valor — RenegociaPJ',
    data: { etapa: 'dividas' },
  },
];
