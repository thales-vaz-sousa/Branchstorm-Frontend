import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { RecentStore } from '@core/storage/recent.store';
import { TeamMemberRole } from '@shared/models/team.model';
import type { TeamResult } from '@shared/models/team.model';
import { fromApiRole, TeamApi, toApiRole } from './team-api.service';

const ENV_KEY = 'bs.env';

function team(role: string | number = 'Owner'): Record<string, unknown> {
  return {
    code: 'team-a',
    name: 'Time A',
    members: [{ teamCode: 'team-a', userCode: 'user-a', role }],
  };
}

describe('TeamApi (contrato do gateway)', () => {
  let api: TeamApi;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem(ENV_KEY, 'demo');
    Object.keys(localStorage)
      .filter((key) => key.startsWith('bs.recent.'))
      .forEach((key) => localStorage.removeItem(key));
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(TeamApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    localStorage.removeItem(ENV_KEY);
    http.verify();
  });

  it('conversores de papel cobrem os dois sentidos', () => {
    expect(toApiRole(TeamMemberRole.Owner)).toBe('Owner');
    expect(fromApiRole('Collaborator')).toBe(TeamMemberRole.Collaborator);
    expect(fromApiRole(2)).toBe(TeamMemberRole.Collaborator);
    expect(fromApiRole('desconhecido')).toBe(TeamMemberRole.Collaborator);
  });

  it('envia role como string e converte a resposta', async () => {
    const promise = firstValueFrom(
      api.updateMembers('team-a', {
        name: 'Time A',
        members: [{ userCode: 'user-a', role: TeamMemberRole.Owner }],
      }),
    );

    const request = http.expectOne((req) => req.url.endsWith('/api/team/team-a'));
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body.members[0].role).toBe('Owner');
    request.flush(team());

    const result = await promise;
    expect(result.members[0]?.role).toBe(TeamMemberRole.Owner);
  });

  it('lista as equipes do usuário pela API e soma os recentes', async () => {
    localStorage.setItem(ENV_KEY, 'local');
    const recent = TestBed.inject(RecentStore);
    recent.addTeam({ code: 'team-b', name: 'Time B', members: [] } as TeamResult);
    recent.addTeam({ code: 'team-a', name: 'Time A', members: [] } as TeamResult);

    const promise = firstValueFrom(api.findByUser('user-a'));

    const list = http.expectOne((req) => req.url.endsWith('/api/team'));
    expect(list.request.params.get('userCode')).toBe('user-a');
    list.flush([team(1)]);

    http
      .expectOne((req) => req.url.endsWith('/api/team/team-b'))
      .flush({ ...team('Admin'), code: 'team-b', name: 'Time B' });

    const teams = await promise;
    expect(teams.map((item) => item.code)).toEqual(['team-a', 'team-b']);
    expect(teams[0]?.members[0]?.role).toBe(TeamMemberRole.Owner);
  });

  it('usa só os recentes se o gateway não tiver a listagem', async () => {
    localStorage.setItem(ENV_KEY, 'local');
    const recent = TestBed.inject(RecentStore);
    recent.addTeam({ code: 'team-a', name: 'Time A', members: [] } as TeamResult);

    const promise = firstValueFrom(api.findByUser('user-a'));

    http
      .expectOne((req) => req.url.endsWith('/api/team'))
      .flush(null, { status: 405, statusText: 'Method Not Allowed' });
    http.expectOne((req) => req.url.endsWith('/api/team/team-a')).flush(team(1));

    const teams = await promise;
    expect(teams).toHaveLength(1);
  });
});
