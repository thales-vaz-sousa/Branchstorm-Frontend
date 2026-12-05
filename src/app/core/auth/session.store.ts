import { computed, Injectable, signal } from '@angular/core';
import type { AuthSession, UserResult } from '@shared/models/user.model';

/**
 * Sessão no `sessionStorage` (Aula 15): some ao fechar a aba e o navegador não a envia
 * sozinho (sem CSRF). Um XSS ainda conseguiria ler o token, por isso ele vale só 30 minutos
 * e a página tem CSP.
 */
const SESSION_KEY = 'bs.session';
/** Chave antiga (localStorage, só o usuário, sem token). Apagada ao carregar. */
const LEGACY_SESSION_KEY = 'bs.session.user';

interface StoredSession {
  readonly user: UserResult;
  readonly accessToken: string | null;
  readonly expiresAt: string | null;
}

@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly _session = signal<StoredSession | null>(this.readSession());
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;

  readonly user = computed(() => this._session()?.user ?? null);
  readonly accessToken = computed(() => this._session()?.accessToken ?? null);
  readonly isAuthenticated = computed(() => this._session() !== null);
  readonly userCode = computed(() => this.user()?.code ?? null);
  readonly initials = computed(() => {
    const name = this.user()?.name;

    if (!name) {
      return '?';
    }

    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  });

  constructor() {
    this.scheduleExpiry();
  }

  /** Login com token (produção e API local). */
  setSession(session: AuthSession): void {
    if (!session?.accessToken || !session.user?.code) {
      throw new Error('Resposta de login sem token.');
    }

    this.store({
      user: session.user,
      accessToken: session.accessToken,
      expiresAt: session.expiresAt ?? null,
    });
  }

  /** Só para o modo demonstração (mocks no navegador, sem back-end e sem token). */
  setUser(user: UserResult): void {
    this.store({ user, accessToken: null, expiresAt: null });
  }

  clear(): void {
    this.clearTimer();
    this._session.set(null);

    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Sem storage: nada a apagar.
    }
  }

  private store(session: StoredSession): void {
    this._session.set(session);

    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
      // Sem storage: a sessão vale só até recarregar.
    }

    this.scheduleExpiry();
  }

  /** Token vencido: encerra a sessão; o guard e o interceptor mandam para o login. */
  private scheduleExpiry(): void {
    this.clearTimer();

    const expiresAt = this._session()?.expiresAt;
    if (!expiresAt) return;

    const remaining = Date.parse(expiresAt) - Date.now();
    if (Number.isNaN(remaining)) return;

    if (remaining <= 0) {
      this.clear();
      return;
    }

    // setTimeout aceita no máximo ~24,8 dias; o token vale 30 minutos.
    this.expiryTimer = setTimeout(() => this.clear(), Math.min(remaining, 2_147_000_000));
  }

  private clearTimer(): void {
    if (this.expiryTimer !== null) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
  }

  private readSession(): StoredSession | null {
    try {
      localStorage.removeItem(LEGACY_SESSION_KEY);
    } catch {
      // ignore
    }

    let raw: string | null;
    try {
      raw = sessionStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }

    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as Partial<StoredSession>;
      const user = parsed.user as Partial<UserResult> | undefined;

      if (user && typeof user.code === 'string' && typeof user.name === 'string') {
        const expiresAt = typeof parsed.expiresAt === 'string' ? parsed.expiresAt : null;

        if (expiresAt && Date.parse(expiresAt) <= Date.now()) {
          sessionStorage.removeItem(SESSION_KEY);
          return null;
        }

        return {
          user: { code: user.code, name: user.name, email: user.email ?? '' },
          accessToken: typeof parsed.accessToken === 'string' ? parsed.accessToken : null,
          expiresAt,
        };
      }
    } catch {
      // JSON inválido: descarta.
    }

    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }

    return null;
  }
}
