import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { RecentStore } from '@core/storage/recent.store';
import { LinkType } from '@shared/models/link.model';
import type { LinkResult } from '@shared/models/link.model';
import { IdeaApi } from './idea-api.service';

const ENV_KEY = 'bs.env';

function link(overrides: Partial<LinkResult> = {}): LinkResult {
  return {
    code: 'root',
    fatherCode: null,
    type: 'Problem',
    title: 'Problema',
    description: null,
    status: 'Open',
    validation: 'NotTested',
    autorCode: 'user-a',
    teamCode: 'team-a',
    reason: null,
    creationDate: '2026-01-01T00:00:00.000Z',
    history: [],
    ...overrides,
  };
}

describe('IdeaApi (contrato do gateway)', () => {
  let api: IdeaApi;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem(ENV_KEY, 'demo');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(IdeaApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    localStorage.removeItem(ENV_KEY);
    http.verify();
  });

  it('envia type em snake_case e normaliza a resposta', async () => {
    const promise = firstValueFrom(
      api.create({ type: LinkType.Solution, title: 'Solução', fatherCode: 'root' }),
    );

    const request = http.expectOne((req) => req.url.endsWith('/api/idea'));
    expect(request.request.body.type).toBe('solution');
    request.flush({
      ...link(),
      code: 'node',
      fatherCode: 'root',
      type: 'solution',
      status: 'open',
      validation: 'not_tested',
    });

    const created = await promise;
    expect(created.type).toBe('Solution');
    expect(created.status).toBe('Open');
    expect(created.validation).toBe('NotTested');
  });

  it('envia validation obrigatório no select', async () => {
    const promise = firstValueFrom(api.select('node', { reason: 'porque sim' }));

    const request = http.expectOne((req) => req.url.endsWith('/api/idea/select/node'));
    expect(request.request.body).toEqual({ validation: 'not_tested', reason: 'porque sim' });
    request.flush(link({ code: 'node' }));

    expect((await promise).code).toBe('node');
  });

  it('trata 404 da árvore como lista vazia', async () => {
    const promise = firstValueFrom(api.findTree('vazia'));

    http.expectOne((req) => req.url.endsWith('/api/idea/tree/vazia')).flush(null, {
      status: 404,
      statusText: 'Not Found',
    });

    expect(await promise).toEqual([]);
  });

  it('usa recentes em vez de GET /api/idea fora da Demo', async () => {
    localStorage.setItem(ENV_KEY, 'local');
    TestBed.inject(RecentStore).addIdea(link());

    const promise = firstValueFrom(api.findRoots('team-a'));

    const request = http.expectOne((req) => req.url.endsWith('/api/idea/root'));
    request.flush(link());

    expect(await promise).toEqual([link()]);
    http.expectNone((req) => req.url.endsWith('/api/idea'));
  });
});
