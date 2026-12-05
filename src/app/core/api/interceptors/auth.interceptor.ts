import { inject } from '@angular/core';
import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { SessionStore } from '@core/auth/session.store';
import { runtimeEnv } from '@core/env/runtime-env';
import { ApiError } from '../api-error';

/** Rotas de login: um 401 aqui é "credencial inválida", não "sessão vencida". */
const AUTH_PATH = '/api/user/auth/';

/**
 * Só a nossa API recebe o token: caminho relativo (`/api/...`, proxy do dev) ou a URL
 * do ambiente selecionado. Nunca o Google, fontes ou qualquer outro site.
 */
export function isOwnApiRequest(url: string): boolean {
  if (url.startsWith('/api/')) return true;

  const base = runtimeEnv.apiUrl();
  if (!base) return false;

  return url === base || url.startsWith(`${base}/`);
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isOwnApiRequest(request.url)) {
    return next(request);
  }

  const session = inject(SessionStore);
  const router = inject(Router);
  const token = session.accessToken();

  // Identidade vai só no Authorization: Bearer. O X-User-Code não é mais enviado
  // (o gateway apaga e os serviços ignoram).
  const authorized = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authorized).pipe(
    catchError((error: unknown) => {
      // Token vencido, adulterado ou ausente: volta ao login (como o sessao.js da aula).
      // O errorInterceptor (depois deste na cadeia) já converte para ApiError.
      if (statusOf(error) === 401 && !request.url.includes(AUTH_PATH) && !runtimeEnv.useMocks()) {
        const returnUrl = router.url && !router.url.startsWith('/entrar') ? router.url : undefined;
        session.clear();
        void router.navigate(['/entrar'], { queryParams: returnUrl ? { returnUrl } : {} });
      }

      return throwError(() => error);
    }),
  );
};

function statusOf(error: unknown): number | null {
  if (error instanceof HttpErrorResponse) return error.status;
  if (error instanceof ApiError) return error.status;
  return null;
}
