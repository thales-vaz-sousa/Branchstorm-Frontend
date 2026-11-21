import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, of, type Observable } from 'rxjs';
import { ApiClient } from '@core/api/api-client';
import { runtimeEnv } from '@core/env/runtime-env';
import { RecentStore } from '@core/storage/recent.store';
import type {
  CreateTeamRequest,
  TeamMember,
  TeamMemberRole,
  TeamMemberRoleName,
  TeamResult,
  UpdateTeamMembersRequest,
} from '@shared/models/team.model';

const ROLE_NAMES = ['Admin', 'Owner', 'Collaborator', 'Evaluator'] as const;

/** Número do UI → string exigida pelo gateway. */
export function toApiRole(role: TeamMemberRole): TeamMemberRoleName {
  return ROLE_NAMES[role] ?? 'Collaborator';
}

/** String do gateway (ou número, se o backend voltar a serializar assim) → número do UI. */
export function fromApiRole(role: TeamMemberRoleName | TeamMemberRole | string): TeamMemberRole {
  if (typeof role === 'number') {
    return role;
  }

  const index = ROLE_NAMES.indexOf(role as TeamMemberRoleName);
  return index < 0 ? 2 : (index as TeamMemberRole);
}

interface ApiTeamMember extends Omit<TeamMember, 'role'> {
  readonly role: TeamMemberRoleName | TeamMemberRole | string;
}

interface ApiTeamResult extends Omit<TeamResult, 'members'> {
  readonly members: readonly ApiTeamMember[];
}

function normalizeTeam(team: ApiTeamResult): TeamResult {
  return {
    ...team,
    members: (team.members ?? []).map((member) => ({
      ...member,
      role: fromApiRole(member.role),
    })),
  };
}

const normalizeTeams = (teams: readonly ApiTeamResult[]): TeamResult[] =>
  (teams ?? []).map(normalizeTeam);

@Injectable({ providedIn: 'root' })
export class TeamApi {
  private readonly api = inject(ApiClient);
  private readonly recent = inject(RecentStore);

  /** O gateway não expõe `GET /api/team`; fora da Demo usamos os recentes. */
  findAll(): Observable<TeamResult[]> {
    return this.findByUser('');
  }

  findByUser(_userCode: string): Observable<TeamResult[]> {
    if (runtimeEnv.useMocks()) {
      return this.api
        .get<ApiTeamResult[]>('/api/team', { userCode: _userCode })
        .pipe(map(normalizeTeams));
    }

    const recent = this.recent.teams();

    if (recent.length === 0) {
      return of([]);
    }

    return forkJoin(
      recent.map((team) =>
        this.findOne(team.code).pipe(catchError(() => of(null))),
      ),
    ).pipe(map((teams) => teams.filter((team): team is TeamResult => team !== null)));
  }

  findOne(code: string): Observable<TeamResult> {
    return this.api.get<ApiTeamResult>(`/api/team/${code}`).pipe(map(normalizeTeam));
  }

  create(request: CreateTeamRequest): Observable<TeamResult> {
    return this.api
      .post<ApiTeamResult>('/api/team', toApiTeam(request))
      .pipe(map(normalizeTeam));
  }

  updateMembers(code: string, request: UpdateTeamMembersRequest): Observable<TeamResult> {
    return this.api
      .patch<ApiTeamResult>(`/api/team/${code}`, toApiTeam(request))
      .pipe(map(normalizeTeam));
  }
}

function toApiTeam(request: CreateTeamRequest | UpdateTeamMembersRequest) {
  return {
    name: request.name,
    members: request.members.map((member) => ({ ...member, role: toApiRole(member.role) })),
  };
}
