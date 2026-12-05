import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SessionStore } from '@core/auth/session.store';
import { authInterceptor } from './auth.interceptor';
import { errorInterceptor } from './error.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let session: SessionStore;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.setItem('bs.env', 'local');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        // Mesma ordem do app.config: o errorInterceptor converte o erro antes de voltar aqui.
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    session = TestBed.inject(SessionStore);
    session.setSession({
      user: { code: 'ana', name: 'Ana', email: 'ana@x.com' },
      accessToken: 'token-da-ana',
      expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
    });
  });

  afterEach(() => {
    controller.verify();
    session.clear();
    localStorage.removeItem('bs.env');
  });

  it('manda o Bearer para a nossa API e não manda X-User-Code', () => {
    void firstValueFrom(http.get('/api/team'));
    const request = controller.expectOne('/api/team').request;

    expect(request.headers.get('Authorization')).toBe('Bearer token-da-ana');
    expect(request.headers.has('X-User-Code')).toBe(false);
  });

  it('não manda o token para outro site', () => {
    void firstValueFrom(http.get('https://accounts.google.com/gsi/status'));
    const request = controller.expectOne('https://accounts.google.com/gsi/status').request;

    expect(request.headers.has('Authorization')).toBe(false);
  });

  it('401 da API encerra a sessão e volta ao login', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const promise = firstValueFrom(http.get('/api/team'));
    controller.expectOne('/api/team').flush(null, { status: 401, statusText: 'Unauthorized' });

    await expect(promise).rejects.toBeTruthy();
    expect(session.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/entrar'], expect.anything());
  });

  it('401 no próprio login não derruba a sessão', async () => {
    const promise = firstValueFrom(http.post('/api/user/auth/google', {}));
    controller
      .expectOne('/api/user/auth/google')
      .flush(null, { status: 401, statusText: 'Unauthorized' });

    await expect(promise).rejects.toBeTruthy();
    expect(session.isAuthenticated()).toBe(true);
  });
});
