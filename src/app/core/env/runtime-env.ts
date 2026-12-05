import { signal } from '@angular/core';
import { environment } from '@env/environment';

/** Ambientes selecionáveis em tempo de execução (recurso provisório de integração). */
export type RuntimeEnvId = 'demo' | 'local' | 'production';

export interface RuntimeEnvOption {
  readonly id: RuntimeEnvId;
  readonly labelKey: string;
  readonly apiUrl: string;
  readonly useMocks: boolean;
  /** Entrar com conta Google em vez de escolher o usuário na lista. */
  readonly googleLogin: boolean;
}

const STORAGE_KEY = 'bs.env';

/** A URL vazia no dev usa o proxy (`/api` → gateway), evitando CORS no navegador. */
export const RUNTIME_ENVIRONMENTS: readonly RuntimeEnvOption[] = [
  { id: 'demo', labelKey: 'env.demo', apiUrl: environment.apiUrl, useMocks: true, googleLogin: false },
  {
    id: 'local',
    labelKey: 'env.local',
    apiUrl: environment.production ? 'http://localhost:5010' : '',
    useMocks: false,
    googleLogin: false,
  },
  {
    id: 'production',
    labelKey: 'env.production',
    apiUrl: 'https://branchstorm.onrender.com',
    useMocks: false,
    googleLogin: true,
  },
];

function readStored(): RuntimeEnvId | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return RUNTIME_ENVIRONMENTS.some((option) => option.id === value)
      ? (value as RuntimeEnvId)
      : null;
  } catch {
    return null;
  }
}

// Produção selecionada por padrão; o Demo (mocks) continua disponível pelo seletor.
const defaultId: RuntimeEnvId = 'production';
const _selected = signal<RuntimeEnvId>(readStored() ?? defaultId);

function current(): RuntimeEnvOption {
  const id = readStored() ?? _selected();
  return RUNTIME_ENVIRONMENTS.find((option) => option.id === id) ?? RUNTIME_ENVIRONMENTS[0]!;
}

/** Fonte única de verdade para base URL e mocks; lida a cada requisição. */
export const runtimeEnv = {
  options: RUNTIME_ENVIRONMENTS,
  selected: _selected.asReadonly(),
  current,
  apiUrl: (): string => current().apiUrl,
  useMocks: (): boolean => current().useMocks,
  /** Login com Google só vale no ambiente que pede e com Client ID configurado. */
  googleLogin: (): boolean => current().googleLogin && !!environment.googleClientId,
  select(id: RuntimeEnvId): void {
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Ambiente sem localStorage: a escolha vale apenas até recarregar.
    }
    _selected.set(id);

    // Stores e banco de mocks são semeados na inicialização: recarregar garante
    // que nenhum dado do ambiente anterior fique em memória.
    window.location.reload();
  },
};
