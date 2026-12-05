import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ApiError } from '../api-error';
import { errorInterceptor } from './error.interceptor';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  it('propaga 404 sem repetir (antes completava sem valor)', async () => {
    const promise = firstValueFrom(http.get('/api/team/x'));
    controller.expectOne('/api/team/x').flush(null, { status: 404, statusText: 'Not Found' });

    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toMatchObject({ kind: 'not-found' });
  });

  it('repete GET em 5xx e propaga o erro ao desistir', async () => {
    vi.useFakeTimers();
    const promise = firstValueFrom(http.get('/api/team'));
    const settled = promise.catch((error: unknown) => error);

    controller.expectOne('/api/team').flush(null, { status: 503, statusText: 'Unavailable' });
    await vi.advanceTimersByTimeAsync(1_000);
    controller.expectOne('/api/team').flush(null, { status: 503, statusText: 'Unavailable' });
    await vi.advanceTimersByTimeAsync(3_000);
    controller.expectOne('/api/team').flush(null, { status: 503, statusText: 'Unavailable' });

    expect(await settled).toMatchObject({ kind: 'server', status: 503 });
    vi.useRealTimers();
  });
});
