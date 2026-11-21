import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, of, tap, throwError, type Observable } from 'rxjs';
import { ApiClient } from '@core/api/api-client';
import { toApiError } from '@core/api/api-error';
import { runtimeEnv } from '@core/env/runtime-env';
import { RecentStore } from '@core/storage/recent.store';
import type {
  CreateLinkRequest,
  LinkResult,
  LinkStatus,
  LinkTypeName,
  LinkValidationName,
  MarkLinkFinalRequest,
  SelectLinkRequest,
} from '@shared/models/link.model';

const LINK_TYPES: Readonly<Record<string, LinkTypeName>> = {
  problem: 'Problem',
  solution: 'Solution',
  version: 'Version',
};

const LINK_STATUSES: Readonly<Record<string, LinkStatus>> = {
  open: 'Open',
  selected: 'Selected',
  discarded: 'Discarded',
  final: 'Final',
};

const LINK_VALIDATIONS: Readonly<Record<string, LinkValidationName>> = {
  nottested: 'NotTested',
  validated: 'Validated',
  refuted: 'Refuted',
};

/** Enums numéricos do UI → strings exigidas pelo gateway. */
export function toApiLinkType(type: CreateLinkRequest['type']): string {
  return (['problem', 'solution', 'version'] as const)[type] ?? 'problem';
}

export function toApiLinkValidation(validation: number): string {
  return (['not_tested', 'validated', 'refuted'] as const)[validation] ?? 'not_tested';
}

function key(value: string | null | undefined): string {
  return (value ?? '').replace(/[_-]/g, '').toLowerCase();
}

/** Aceita PascalCase (`Problem`) e snake_case (`problem`) na resposta. */
export function normalizeLink(link: LinkResult): LinkResult {
  return {
    ...link,
    type: LINK_TYPES[key(link.type)] ?? 'Problem',
    status: LINK_STATUSES[key(link.status)] ?? 'Open',
    validation: LINK_VALIDATIONS[key(link.validation)] ?? 'NotTested',
  };
}

const normalizeLinks = (links: readonly LinkResult[]): LinkResult[] => links.map(normalizeLink);

@Injectable({ providedIn: 'root' })
export class IdeaApi {
  private readonly api = inject(ApiClient);
  private readonly recent = inject(RecentStore);

  /** O gateway não expõe `GET /api/idea`; fora da Demo usamos os recentes. */
  findRoots(teamCode?: string): Observable<LinkResult[]> {
    if (runtimeEnv.useMocks()) {
      return this.api
        .get<LinkResult[]>('/api/idea', { teamCode })
        .pipe(map((links) => normalizeLinks(links ?? [])));
    }

    const recent = this.recent
      .ideas()
      .filter((idea) => !teamCode || idea.teamCode === teamCode);

    if (recent.length === 0) {
      return of([]);
    }

    return forkJoin(
      recent.map((idea) =>
        this.findOne(idea.code).pipe(catchError(() => of(null))),
      ),
    ).pipe(map((links) => links.filter((link): link is LinkResult => link !== null)));
  }

  findOne(code: string): Observable<LinkResult> {
    return this.api.get<LinkResult>(`/api/idea/${code}`).pipe(map(normalizeLink));
  }

  findTree(rootCode: string): Observable<LinkResult[]> {
    return this.api.get<LinkResult[]>(`/api/idea/tree/${rootCode}`).pipe(
      map((links) => normalizeLinks(links ?? [])),
      catchError((error: unknown) =>
        toApiError(error).kind === 'not-found' ? of([]) : throwError(() => error),
      ),
    );
  }

  create(request: CreateLinkRequest): Observable<LinkResult> {
    return this.api
      .post<LinkResult>('/api/idea', { ...request, type: toApiLinkType(request.type) })
      .pipe(
        map(normalizeLink),
        tap((created) => {
          if (!request.fatherCode) {
            this.recent.addIdea(created);
          }
        }),
      );
  }

  select(code: string, request: SelectLinkRequest = {}): Observable<LinkResult> {
    // `Validation` é obrigatório no DTO do gateway; o serviço de Ideias usa só `Reason`.
    return this.api
      .put<LinkResult>(`/api/idea/select/${code}`, {
        validation: 'not_tested',
        reason: request.reason ?? null,
      })
      .pipe(map(normalizeLink));
  }

  /** Ainda não existe no gateway: fora da Demo a ação é escondida na UI. */
  markFinal(_code: string, _request: MarkLinkFinalRequest = {}): Observable<LinkResult> {
    return this.api
      .put<LinkResult>(`/api/idea/final/${_code}`, _request)
      .pipe(map(normalizeLink));
  }
}
