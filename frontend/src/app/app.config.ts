import {
  type ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './core/http/auth.interceptor';
import { mockBackendInterceptor } from './core/mock/mock-backend.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    /*
     * A ordem importa: authInterceptor injeta o Bearer, e so depois o mock
     * responde. Na Etapa 3 o mockBackendInterceptor sai desta lista e o
     * BASE_API passa a apontar para a Function URL — nada mais muda.
     */
    provideHttpClient(withInterceptors([authInterceptor, mockBackendInterceptor])),
  ],
};
