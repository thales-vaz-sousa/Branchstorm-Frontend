import { runtimeEnv } from '@core/env/runtime-env';

export type MockService = 'users' | 'teams' | 'ideas' | 'hypotheses' | 'feedback';

export const MOCK_SERVICES: readonly MockService[] = [
  'users',
  'teams',
  'ideas',
  'hypotheses',
  'feedback',
];

export const MOCK_KEYS: Readonly<Record<MockService, string>> = {
  users: 'bs.mock.users',
  teams: 'bs.mock.teams',
  ideas: 'bs.mock.ideas',
  hypotheses: 'bs.mock.hypotheses',
  feedback: 'bs.mock.feedback',
};

export const MOCK_DB_KEY = 'bs.mock.db.v3';

/** Mocks só valem no ambiente Demo; as flags por serviço valem dentro dele. */
export function isMockEnabled(service: MockService): boolean {
  if (!runtimeEnv.useMocks()) {
    return false;
  }

  const stored = localStorage.getItem(MOCK_KEYS[service]);
  return stored === null ? true : stored === 'true';
}

export function anyMockEnabled(): boolean {
  return MOCK_SERVICES.some((service) => isMockEnabled(service));
}

export function setMockEnabled(service: MockService, enabled: boolean): void {
  localStorage.setItem(MOCK_KEYS[service], String(enabled));
  window.location.reload();
}

export function resetMockData(): void {
  for (const key of Object.values(MOCK_KEYS)) {
    localStorage.removeItem(key);
  }
  localStorage.removeItem(MOCK_DB_KEY);
  window.location.reload();
}
