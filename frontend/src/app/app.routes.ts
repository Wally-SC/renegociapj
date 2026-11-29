/**
 * Rotas da jornada. Uma feature por chunk: cada entrada usa loadChildren,
 * entao o bundle inicial carrega so a tela de entrada.
 */
import type { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'entrar' },
  {
    path: 'entrar',
    loadChildren: () => import('./features/entrada/entrada.routes').then((m) => m.rotas),
  },
  {
    path: 'contratos',
    canActivate: [authGuard],
    loadChildren: () => import('./features/dividas/dividas.routes').then((m) => m.rotas),
  },
  {
    path: 'contrato',
    canActivate: [authGuard],
    loadChildren: () => import('./features/divida/divida.routes').then((m) => m.rotas),
  },
  {
    path: 'simulacao',
    canActivate: [authGuard],
    loadChildren: () => import('./features/simulacao/simulacao.routes').then((m) => m.rotas),
  },
  {
    path: 'proposta',
    canActivate: [authGuard],
    loadChildren: () => import('./features/proposta/proposta.routes').then((m) => m.rotas),
  },
  {
    path: 'acordos',
    canActivate: [authGuard],
    loadChildren: () => import('./features/acordos/acordos.routes').then((m) => m.rotas),
  },
  {
    path: 'simulacao-expirada',
    loadChildren: () =>
      import('./features/simulacao-expirada/simulacao-expirada.routes').then((m) => m.rotas),
  },
  {
    path: 'componentes',
    loadChildren: () => import('./features/showcase/showcase.routes').then((m) => m.rotas),
  },
  { path: '**', redirectTo: 'entrar' },
];
