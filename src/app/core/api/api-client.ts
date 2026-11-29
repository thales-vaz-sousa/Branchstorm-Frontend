import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { runtimeEnv } from '@core/env/runtime-env';

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Readonly<Record<string, QueryValue | readonly string[]>>;

@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);

  get<T>(path: string, params?: QueryParams): Observable<T> {
    return this.http.get<T>(this.url(path), { params: this.toParams(params) });
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(this.url(path), body);
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(this.url(path), body);
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.http.patch<T>(this.url(path), body);
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(this.url(path));
  }

  private url(path: string): string {
    const base = runtimeEnv.apiUrl();
    if (!base) return path;

    // Em produção (não-mock) o gateway exige prefixo de serviço:
    // /api/user -> /user/api/user, /api/idea/tree/x -> /idea/api/idea/tree/x
    if (!runtimeEnv.useMocks() && path.startsWith('/api/')) {
      const segments = path.split('/');
      const service = segments[2];
      if (service) {
        const rest = segments.slice(3).join('/');
        const prefixed = rest
          ? `/${service}/api/${service}/${rest}`
          : `/${service}/api/${service}`;
        return `${base}${prefixed}`;
      }
    }

    return `${base}${path}`;
  }

  private toParams(params?: QueryParams): HttpParams {
    let httpParams = new HttpParams();

    if (!params) {
      return httpParams;
    }

    for (const [key, value] of Object.entries(params)) {
      if (value === null || value === undefined) {
        continue;
      }

      if (Array.isArray(value)) {
        for (const item of value) {
          httpParams = httpParams.append(key, item);
        }
        continue;
      }

      httpParams = httpParams.set(key, String(value));
    }

    return httpParams;
  }
}
