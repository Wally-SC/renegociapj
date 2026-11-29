/**
 * Injeta o Bearer em toda chamada protegida e trata o 401: encerra a sessao
 * e manda para a tela de entrada, preservando o destino.
 */
import { inject } from '@angular/core';
import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { BASE_API } from '../config';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const protegida = req.url.startsWith(BASE_API) && !req.url.startsWith(`${BASE_API}/auth/`);
  const token = auth.token;

  const requisicao =
    protegida && token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(requisicao).pipe(
    catchError((erro: unknown) => {
      if (erro instanceof HttpErrorResponse && erro.status === 401 && protegida) {
        auth.sair();
        void router.navigate(['/entrar'], { queryParams: { motivo: 'sessao' } });
      }
      return throwError(() => erro);
    }),
  );
};
