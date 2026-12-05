import { inject } from '@angular/core';
import type { HttpInterceptorFn } from '@angular/common/http';
import { catchError, retry, throwError, timeout, timer } from 'rxjs';
import { NotificationService } from '@core/ui/notification.service';
import { toApiError } from '../api-error';

const REQUEST_TIMEOUT_MS = 90_000;
const GET_RETRY_DELAYS = [1_000, 3_000];

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const notifications = inject(NotificationService);
  const source = next(request).pipe(timeout({ each: REQUEST_TIMEOUT_MS }));

  // Só repete GET em falha de rede ou 5xx. Timeout não repete (seriam mais 90s
  // de tela carregando a cada tentativa) e, ao desistir, o erro é propagado:
  // completar sem valor deixava a tela sem resposta e sem mensagem.
  const retried =
    request.method === 'GET'
      ? source.pipe(
          retry({
            count: GET_RETRY_DELAYS.length,
            delay: (error: unknown, retryCount: number) => {
              const kind = toApiError(error).kind;

              if (kind !== 'network' && kind !== 'server') {
                return throwError(() => error);
              }

              return timer(GET_RETRY_DELAYS[retryCount - 1] ?? 0);
            },
          }),
        )
      : source;

  return retried.pipe(
    catchError((error: unknown) => {
      const apiError = toApiError(error);

      if (
        apiError.kind === 'network' ||
        apiError.kind === 'server' ||
        apiError.kind === 'timeout' ||
        apiError.kind === 'unknown'
      ) {
        notifications.error(apiError.message);
      }

      return throwError(() => apiError);
    }),
  );
};
