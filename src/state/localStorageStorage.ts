import { normalizeLayout } from '../domain/dashboardLayout';
import { isValidDate } from '../domain/dates';
import { normalizeHiddenNews } from '../domain/news';
import { validateInterests } from '../domain/profile';
import { normalizeSpreads } from '../domain/tarot';
import { emptyState, type AppState, type StoragePort } from './storage';

export const STORAGE_KEY = 'personal-calendar:state';
const FORMAT_VERSION = 1;

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const isDate = (v: unknown): v is string => typeof v === 'string' && isValidDate(v);

function isSchedule(v: unknown): boolean {
  return v === 'daily' || (Array.isArray(v) && v.every((d) => Number.isInteger(d) && d >= 1 && d <= 7));
}

function isAppState(v: unknown): v is AppState {
  if (!isObject(v) || !Array.isArray(v.habits) || !Array.isArray(v.marks)) return false;
  if (v.profile !== undefined) {
    if (!isObject(v.profile) || !isDate(v.profile.birthDate) || !isStringArray(v.profile.interests)) return false;
  }
  const habitsOk = v.habits.every(
    (h) =>
      isObject(h) && typeof h.id === 'string' && typeof h.title === 'string' && isSchedule(h.schedule) && isDate(h.createdOn),
  );
  const marksOk = v.marks.every((m) => isObject(m) && typeof m.habitId === 'string' && isDate(m.date));
  return habitsOk && marksOk;
}

export class LocalStorageStorage implements StoragePort {
  constructor(private readonly kv: KeyValueStore) {}

  load(): AppState {
    try {
      const raw = this.kv.getItem(STORAGE_KEY);
      if (!raw) return emptyState();
      const parsed: unknown = JSON.parse(raw);
      if (!isObject(parsed) || parsed.version !== FORMAT_VERSION || !isAppState(parsed.state)) return emptyState();
      const { spreads: rawSpreads, hiddenNews: rawHidden, hiddenNewsTopics: rawTopics, tileLayout: rawLayout, likedNews: _legacyLikes, ...rest } = parsed.state as AppState & {
        likedNews?: unknown;
      };
      const spreads = normalizeSpreads(rawSpreads);
      const hiddenNews = normalizeHiddenNews(rawHidden);
      const hiddenNewsTopics = Object.fromEntries(hiddenNews.flatMap((id) => {
        const tags = isObject(rawTopics) ? rawTopics[id] : undefined;
        return isStringArray(tags) ? [[id, validateInterests(tags)]] : [];
      }));
      const tileLayout = normalizeLayout(rawLayout);
      return {
        ...rest,
        ...(tileLayout ? { tileLayout } : {}),
        ...(spreads.length ? { spreads } : {}),
        ...(hiddenNews.length ? { hiddenNews } : {}),
        ...(Object.keys(hiddenNewsTopics).length ? { hiddenNewsTopics } : {}),
      };
    } catch {
      return emptyState();
    }
  }

  save(state: AppState): void {
    try {
      this.kv.setItem(STORAGE_KEY, JSON.stringify({ version: FORMAT_VERSION, state }));
    } catch {
      return;
    }
  }
}
