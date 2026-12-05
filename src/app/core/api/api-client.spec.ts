import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiClient } from './api-client';

describe('ApiClient (ambiente de produção)', () => {
  let api: ApiClient;
  let http: HttpTestingController;
  const base = 'https://branchstorm.onrender.com';

  beforeEach(() => {
    localStorage.setItem('bs.env', 'production');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ApiClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    localStorage.removeItem('bs.env');
    http.verify();
  });

  it.each([
    ['/api/user', `${base}/user/api/user`],
    ['/api/team/abc', `${base}/team/api/team/abc`],
    ['/api/idea/tree/abc', `${base}/idea/api/idea/tree/abc`],
    ['/api/hypothesis/result/abc', `${base}/hypothesis/api/hypothesis/result/abc`],
    ['/api/feedbacks', `${base}/feedback/api/feedbacks`],
  ])('mapeia %s para a location do gateway', (path, expected) => {
    api.get(path).subscribe();
    http.expectOne(expected).flush(null);
  });

  it('envia linkCodes repetido na query', () => {
    api.get('/api/feedbacks', { linkCodes: ['a', 'b'] }).subscribe();
    const request = http.expectOne((req) => req.url === `${base}/feedback/api/feedbacks`);
    expect(request.request.params.getAll('linkCodes')).toEqual(['a', 'b']);
    request.flush([]);
  });
});
