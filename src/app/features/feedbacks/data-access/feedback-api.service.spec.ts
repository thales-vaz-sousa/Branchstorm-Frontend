import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { FeedbackApi } from './feedback-api.service';

describe('FeedbackApi (contrato do gateway)', () => {
  let api: FeedbackApi;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.setItem('bs.env', 'demo');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(FeedbackApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    localStorage.removeItem('bs.env');
    http.verify();
  });

  it('envia text no POST e converte para test no UI', async () => {
    const promise = firstValueFrom(
      api.create({ linkCode: 'node', autorCode: 'user-a', test: 'Comentário', rating: 4 }),
    );

    const request = http.expectOne((req) => req.url.endsWith('/api/feedbacks'));
    expect(request.request.body).toMatchObject({
      linkCode: 'node',
      autorCode: 'user-a',
      text: 'Comentário',
      rating: 4,
    });
    expect(request.request.body.test).toBeUndefined();
    request.flush({
      code: 'fb-1',
      linkCode: 'node',
      autorCode: 'user-a',
      text: 'Comentário',
      rating: 4,
      creationDate: '2026-01-01T00:00:00.000Z',
    });

    const created = await promise;
    expect(created.test).toBe('Comentário');
    expect((created as unknown as Record<string, unknown>)['text']).toBeUndefined();
  });

  it('normaliza text da listagem', async () => {
    const promise = firstValueFrom(api.list('node'));

    http.expectOne((req) => req.url.endsWith('/api/feedbacks')).flush([
      {
        code: 'fb-1',
        linkCode: 'node',
        autorCode: 'user-a',
        text: 'Outro comentário',
        rating: 5,
        creationDate: '2026-01-01T00:00:00.000Z',
      },
    ]);

    expect((await promise)[0]?.test).toBe('Outro comentário');
  });
});
