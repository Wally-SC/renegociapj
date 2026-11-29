/** Barra as rotas da jornada quando nao ha sessao aberta. */
import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';

import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_rota, estado) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.autenticado()) {
    return true;
  }

  return router.createUrlTree(['/entrar'], {
    queryParams: { motivo: 'sessao', destino: estado.url },
  });
};
