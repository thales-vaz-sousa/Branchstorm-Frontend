import { computed, Injectable, signal } from '@angular/core';
import { runtimeEnv } from '@core/env/runtime-env';
import type { LinkResult, RecentIdea } from '@shared/models/link.model';
import type { TeamResult } from '@shared/models/team.model';

export interface RecentTeam {
  readonly code: string;
  readonly name: string;
  readonly lastOpenedAt: string;
}

const LEGACY_TEAMS_KEY = 'bs.recent.teams';
const LEGACY_IDEAS_KEY = 'bs.recent.ideas';
const MAX_RECENT = 8;

/** Códigos reais da API são GUIDs; os do mock são slugs (`team-satc`, ...). */
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Os recentes ficam separados por ambiente (demo, local, produção): antes uma
 * única chave misturava os dados do mock com os da API real.
 */
function scopedKey(base: string): string {
  return `${base}.${runtimeEnv.current().id}`;
}

/** Move os recentes da chave antiga (sem ambiente) para a chave de cada ambiente. */
function migrateLegacy(legacyKey: string): void {
  let raw: string | null;

  try {
    raw = localStorage.getItem(legacyKey);
  } catch {
    return;
  }

  if (raw === null) {
    return;
  }

  localStorage.removeItem(legacyKey);

  let items: { code?: unknown }[];
  try {
    const parsed = JSON.parse(raw) as unknown;
    items = Array.isArray(parsed) ? (parsed as { code?: unknown }[]) : [];
  } catch {
    return;
  }

  const env = runtimeEnv.current();
  const isReal = (item: { code?: unknown }) => typeof item.code === 'string' && GUID.test(item.code);
  const target = scopedKey(legacyKey);

  // Só os itens que pertencem ao ambiente atual vão para a chave dele.
  const kept = env.useMocks ? items.filter((item) => !isReal(item)) : items.filter(isReal);

  if (kept.length > 0 && localStorage.getItem(target) === null) {
    localStorage.setItem(target, JSON.stringify(kept));
  }
}

@Injectable({ providedIn: 'root' })
export class RecentStore {
  // Trocar de ambiente recarrega a página, então as chaves são fixadas aqui.
  private readonly teamsKey = RecentStore.prepare(LEGACY_TEAMS_KEY);
  private readonly ideasKey = RecentStore.prepare(LEGACY_IDEAS_KEY);

  private readonly _teams = signal<readonly RecentTeam[]>(this.read<RecentTeam>(this.teamsKey));
  private readonly _ideas = signal<readonly RecentIdea[]>(this.read<RecentIdea>(this.ideasKey));

  readonly teams = this._teams.asReadonly();
  readonly ideas = this._ideas.asReadonly();
  readonly hasTeams = computed(() => this._teams().length > 0);
  readonly hasIdeas = computed(() => this._ideas().length > 0);

  addTeam(team: TeamResult): void {
    const next: RecentTeam[] = [
      { code: team.code, name: team.name, lastOpenedAt: new Date().toISOString() },
      ...this._teams().filter((item) => item.code !== team.code),
    ].slice(0, MAX_RECENT);

    this._teams.set(next);
    this.write(this.teamsKey, next);
  }

  addIdea(link: LinkResult): void {
    const next: RecentIdea[] = [
      {
        code: link.code,
        title: link.title,
        teamCode: link.teamCode,
        lastOpenedAt: new Date().toISOString(),
      },
      ...this._ideas().filter((item) => item.code !== link.code),
    ].slice(0, MAX_RECENT);

    this._ideas.set(next);
    this.write(this.ideasKey, next);
  }

  removeIdea(code: string): void {
    const next = this._ideas().filter((item) => item.code !== code);
    this._ideas.set(next);
    this.write(this.ideasKey, next);
  }

  clearIdeas(): void {
    this._ideas.set([]);
    this.write(this.ideasKey, []);
  }

  private static prepare(legacyKey: string): string {
    migrateLegacy(legacyKey);
    return scopedKey(legacyKey);
  }

  private read<T>(key: string): readonly T[] {
    const raw = localStorage.getItem(key);

    if (!raw) {
      return [];
    }

    try {
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      localStorage.removeItem(key);
      return [];
    }
  }

  private write(key: string, value: readonly unknown[]): void {
    localStorage.setItem(key, JSON.stringify(value));
  }
}
