import { layoutFor, type TileCells } from '../domain/dashboardLayout';
import { isValidDate, parseDate, type LocalDate } from '../domain/dates';
import { fail, ok, type Result } from '../domain/errors';
import { canMark, validateTitle, type Habit, type Schedule } from '../domain/habits';
import { MAX_HIDDEN } from '../domain/news';
import { validateBirthDate, validateInterests } from '../domain/profile';
import { canRoll, drawRoll, findSpread, withRoll } from '../domain/tarot';
import type { Random } from '../domain/random';
import type { Clock } from './clock';
import { SystemRandom } from './random';
import type { AppState, StoragePort } from './storage';

export interface View {
  state: AppState;
  today: LocalDate;
  selectedDay: LocalDate;
  month: { year: number; month: number };
}

export interface Store {
  getView(): View;
  subscribe(listener: () => void): () => void;
  saveProfile(birthDate: string, interests: readonly string[]): Result<void>;
  createHabit(title: string, schedule: Schedule): Result<Habit>;
  markDone(habitId: string, day: LocalDate): Result<void>;
  selectDay(day: LocalDate): void;
  selectMonth(year: number, month: number): void;
  rollTarot(day: LocalDate): Result<number>;
  hideNews(newsId: string, tags?: readonly string[]): boolean;
  restoreNews(newsId: string): void;
  resetAdaptation(): boolean;
  saveTileLayout(cells: TileCells): void;
  resetTileLayout(): void;
}

export interface StoreDeps {
  clock: Clock;
  storage: StoragePort;
  random?: Random;
}

function nextHabitId(habits: readonly Habit[]): string {
  const max = habits.reduce((acc, h) => {
    const n = /^h(\d+)$/.exec(h.id);
    return n ? Math.max(acc, Number(n[1])) : acc;
  }, 0);
  return `h${max + 1}`;
}

function normalizeSchedule(schedule: Schedule): Schedule {
  if (schedule === 'daily') return 'daily';
  return [...new Set(schedule.filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))].sort((a, b) => a - b);
}

export function createStore({ clock, storage, random = new SystemRandom() }: StoreDeps): Store {
  let state: AppState = storage.load();
  const today0 = parseDate(clock.today());
  let selectedDay: LocalDate = clock.today();
  let month = { year: today0.year, month: today0.month };
  const listeners = new Set<() => void>();

  const notify = () => listeners.forEach((l) => l());
  const commit = (next: AppState) => {
    state = next;
    storage.save(state);
    notify();
  };

  return {
    getView: () => ({ state, today: clock.today(), selectedDay, month }),

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    saveProfile(birthDate, interests) {
      const date = validateBirthDate(birthDate, clock.today());
      if (!date.ok) return fail(date.error);
      commit({ ...state, profile: { birthDate: date.value, interests: validateInterests(interests) } });
      return ok(undefined);
    },

    createHabit(title, schedule) {
      const t = validateTitle(title);
      if (!t.ok) return fail(t.error);
      const habit: Habit = {
        id: nextHabitId(state.habits),
        title: t.value,
        schedule: normalizeSchedule(schedule),
        createdOn: clock.today(),
      };
      commit({ ...state, habits: [...state.habits, habit] });
      return ok(habit);
    },

    markDone(habitId, day) {
      const habit = state.habits.find((h) => h.id === habitId);
      if (!habit) return fail('NOT_SCHEDULED');
      const check = canMark(habit, day, clock.today());
      if (!check.ok) return check;
      if (state.marks.some((m) => m.habitId === habitId && m.date === day)) return ok(undefined);
      commit({ ...state, marks: [...state.marks, { habitId, date: day }] });
      return ok(undefined);
    },

    rollTarot(day) {
      if (!isValidDate(day)) return fail('NONEXISTENT_DATE');
      const current = findSpread(state.spreads, day);
      const check = canRoll(current, day, clock.today());
      if (!check.ok) return check;
      const roll = drawRoll(random, current?.rolls ?? []);
      commit({ ...state, spreads: withRoll(state.spreads, day, roll) });
      return ok(roll);
    },

    hideNews(newsId, tags) {
      const hidden = state.hiddenNews ?? [];
      if (!newsId || newsId.length > 200 || hidden.includes(newsId) || hidden.length >= MAX_HIDDEN) return false;
      const hiddenNewsTopics = tags ? { ...state.hiddenNewsTopics, [newsId]: validateInterests(tags) } : state.hiddenNewsTopics;
      commit({ ...state, hiddenNews: [...hidden, newsId], ...(hiddenNewsTopics ? { hiddenNewsTopics } : {}) });
      return true;
    },

    restoreNews(newsId) {
      const hidden = state.hiddenNews ?? [];
      if (!hidden.includes(newsId)) return;
      const left = hidden.filter((id) => id !== newsId);
      const { hiddenNews: _removed, hiddenNewsTopics: savedTopics, ...rest } = state;
      const hiddenNewsTopics = { ...savedTopics };
      delete hiddenNewsTopics[newsId];
      commit(left.length ? { ...rest, hiddenNews: left, ...(Object.keys(hiddenNewsTopics).length ? { hiddenNewsTopics } : {}) } : rest);
    },

    resetAdaptation() {
      if (!state.hiddenNews?.length) return false;
      const { hiddenNews: _removed, hiddenNewsTopics: _topics, ...rest } = state;
      commit(rest);
      return true;
    },

    saveTileLayout(cells) {
      commit({ ...state, tileLayout: layoutFor(cells) });
    },

    resetTileLayout() {
      if (!state.tileLayout) return;
      const { tileLayout: _removed, ...rest } = state;
      commit(rest);
    },

    selectDay(day) {
      if (!isValidDate(day)) return;
      const p = parseDate(day);
      selectedDay = day;
      month = { year: p.year, month: p.month };
      notify();
    },

    selectMonth(year, m) {
      const index = year * 12 + (m - 1);
      month = { year: Math.floor(index / 12), month: (((index % 12) + 12) % 12) + 1 };
      notify();
    },
  };
}
