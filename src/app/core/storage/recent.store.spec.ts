import { TestBed } from '@angular/core/testing';
import type { TeamResult } from '@shared/models/team.model';
import { RecentStore } from './recent.store';

const GUID = '0f8fad5b-d9cb-469f-a165-70867728950e';

function clear(): void {
  Object.keys(localStorage)
    .filter((key) => key.startsWith('bs.recent') || key === 'bs.env')
    .forEach((key) => localStorage.removeItem(key));
}

function store(env: string): RecentStore {
  localStorage.setItem('bs.env', env);
  TestBed.resetTestingModule();
  return TestBed.inject(RecentStore);
}

describe('RecentStore (recentes por ambiente)', () => {
  beforeEach(clear);
  afterEach(clear);

  it('não mostra recentes da Demo em produção', () => {
    store('demo').addTeam({ code: 'team-satc', name: 'SATC Inovação', members: [] } as TeamResult);
    store('production').addTeam({ code: GUID, name: 'Test', members: [] } as TeamResult);

    expect(store('production').teams().map((team) => team.name)).toEqual(['Test']);
    expect(store('demo').teams().map((team) => team.name)).toEqual(['SATC Inovação']);
  });

  it('migra a chave antiga mantendo só os itens reais em produção', () => {
    localStorage.setItem(
      'bs.recent.teams',
      JSON.stringify([
        { code: GUID, name: 'Test', lastOpenedAt: '2026-12-05T00:00:00Z' },
        { code: 'team-satc', name: 'SATC Inovação', lastOpenedAt: '2026-11-21T00:00:00Z' },
      ]),
    );

    expect(store('production').teams().map((team) => team.name)).toEqual(['Test']);
    expect(localStorage.getItem('bs.recent.teams')).toBeNull();
  });
});
