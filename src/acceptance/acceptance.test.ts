import { describe, expect, it } from 'vitest';
import { habitsForDay, currentStreak, monthGrid } from '../domain/history';
import { ageInFullYears, INTEREST_TOPICS, zodiacSign } from '../domain/profile';
import { FixedClock } from '../state/clock';
import { InMemoryStorage } from '../state/storage';
import { createStore } from '../state/store';

const TODAY = '2026-12-13';

function app(today = TODAY) {
  const clock = new FixedClock(today);
  const store = createStore({ clock, storage: new InMemoryStorage() });
  return { clock, store };
}

describe('E1-FR1 profile', () => {
  it('E1-FR1 AC-1: valid birth date shows age and zodiac sign', () => {
    const { store } = app();
    expect(store.saveProfile('1990-05-15', []).ok).toBe(true);
    const { profile } = store.getView().state;
    expect(ageInFullYears(profile!.birthDate, TODAY)).toBe(36);
    expect(zodiacSign(profile!.birthDate)).toBe('Телец');
  });
  it('E1-FR1 AC-2: future birth date is rejected, profile not saved', () => {
    const { store } = app();
    expect(store.saveProfile('2026-12-14', [])).toEqual({ ok: false, error: 'FUTURE_DATE' });
    expect(store.getView().state.profile).toBeUndefined();
  });
  it('E1-FR1 AC-3: nonexistent date (30 Feb) is rejected, profile not saved', () => {
    const { store } = app();
    expect(store.saveProfile('2001-02-30', [])).toEqual({ ok: false, error: 'NONEXISTENT_DATE' });
    expect(store.getView().state.profile).toBeUndefined();
  });
  it('E1-FR1 AC-4: chosen topics from the fixed list are shown as interests', () => {
    const { store } = app();
    const picked = [INTEREST_TOPICS[0]!, INTEREST_TOPICS[3]!];
    store.saveProfile('1990-05-15', picked);
    expect(store.getView().state.profile!.interests).toEqual(picked);
  });
  it('E1-FR1 AC-5: changing birth date and interests updates age, sign and interests', () => {
    const { store } = app();
    store.saveProfile('1990-05-15', [INTEREST_TOPICS[0]!]);
    store.saveProfile('1985-11-30', [INTEREST_TOPICS[1]!]);
    const { profile } = store.getView().state;
    expect(ageInFullYears(profile!.birthDate, TODAY)).toBe(41);
    expect(zodiacSign(profile!.birthDate)).toBe('Стрелец');
    expect(profile!.interests).toEqual([INTEREST_TOPICS[1]]);
  });
  it('E1-FR1 AC-6: no profile yet, app is usable and profile is absent', () => {
    const { store } = app();
    expect(store.getView().state.profile).toBeUndefined();
    expect(store.getView().selectedDay).toBe(TODAY);
  });
});

describe('E1-FR2 habits', () => {
  it('E1-FR2 AC-1: daily habit is listed every day from creation', () => {
    const { store } = app();
    store.createHabit('Зарядка', 'daily');
    const { habits } = store.getView().state;
    for (const day of ['2026-12-13', '2026-12-14', '2026-12-20', '2027-01-01']) {
      expect(habitsForDay(habits, day)).toHaveLength(1);
    }
  });
  it('E1-FR2 AC-2: weekday habit is listed only on chosen weekdays', () => {
    const { store } = app();
    store.createHabit('Бег', [1, 3]);
    const { habits } = store.getView().state;
    expect(habitsForDay(habits, '2026-12-14')).toHaveLength(1);
    expect(habitsForDay(habits, '2026-12-16')).toHaveLength(1);
    expect(habitsForDay(habits, '2026-12-15')).toHaveLength(0);
    expect(habitsForDay(habits, '2026-12-20')).toHaveLength(0);
  });
  it('E1-FR2 AC-3: empty title is rejected, habit not created', () => {
    const { store } = app();
    expect(store.createHabit('', 'daily')).toEqual({ ok: false, error: 'EMPTY_TITLE' });
    expect(store.getView().state.habits).toHaveLength(0);
  });
  it('E1-FR2 AC-4: habit is not shown on days before it was created', () => {
    const { store } = app();
    store.createHabit('Зарядка', 'daily');
    expect(habitsForDay(store.getView().state.habits, '2026-12-12')).toHaveLength(0);
  });
  it('E1-FR2 AC-5: no habits gives an empty list', () => {
    const { store } = app();
    expect(store.getView().state.habits).toEqual([]);
  });
});

describe('E1-FR3 marks and E1-BR1', () => {
  function withHabit() {
    const { clock, store } = app('2026-12-08');
    store.createHabit('Зарядка', 'daily');
    clock.set(TODAY);
    return store;
  }

  it('E1-FR3 AC-1: marking shows done on that day and not on other days', () => {
    const store = withHabit();
    store.markDone('h1', '2026-12-12');
    const { marks } = store.getView().state;
    expect(marks).toEqual([{ habitId: 'h1', date: '2026-12-12' }]);
    expect(marks.some((m) => m.date === '2026-12-11' || m.date === TODAY)).toBe(false);
  });
  it('E1-FR3 AC-2: another selected day shows its own habits and marks', () => {
    const store = withHabit();
    store.markDone('h1', '2026-12-12');
    store.selectDay('2026-12-12');
    const a = store.getView();
    expect(a.state.marks.filter((m) => m.date === a.selectedDay)).toHaveLength(1);
    store.selectDay('2026-12-11');
    const b = store.getView();
    expect(habitsForDay(b.state.habits, b.selectedDay)).toHaveLength(1);
    expect(b.state.marks.filter((m) => m.date === b.selectedDay)).toHaveLength(0);
  });
  it('E1-FR3 AC-3: a past day can be marked and the mark is kept for that day', () => {
    const store = withHabit();
    expect(store.markDone('h1', '2026-12-09').ok).toBe(true);
    expect(store.getView().state.marks).toEqual([{ habitId: 'h1', date: '2026-12-09' }]);
  });
  it('E1-FR3 AC-4 / E1-BR1: a future day cannot be marked', () => {
    const store = withHabit();
    expect(store.markDone('h1', '2026-12-14')).toEqual({ ok: false, error: 'FUTURE_DAY' });
    expect(store.getView().state.marks).toEqual([]);
  });
  it('E1-BR1: today and the past are allowed, the future is not', () => {
    const store = withHabit();
    expect(store.markDone('h1', TODAY).ok).toBe(true);
    expect(store.markDone('h1', '2026-12-12').ok).toBe(true);
    expect(store.markDone('h1', '2026-12-15').ok).toBe(false);
  });
  it('E1-FR3 AC-5: an unscheduled habit is not in the day list', () => {
    const { store } = app();
    store.createHabit('Бег', [1]);
    expect(habitsForDay(store.getView().state.habits, '2026-12-13')).toHaveLength(0);
  });
});

describe('E1-FR4 calendar and streak', () => {
  it('E1-FR4 AC-1: every day of the month is none / partial / all', () => {
    const { clock, store } = app('2026-12-01');
    store.createHabit('A', 'daily');
    store.createHabit('B', 'daily');
    clock.set(TODAY);
    store.markDone('h1', '2026-12-02');
    store.markDone('h2', '2026-12-02');
    store.markDone('h1', '2026-12-03');
    const v = store.getView();
    const cells = monthGrid(2026, 12, v.state.habits, v.state.marks).flat().filter((c) => c !== null);
    expect(cells).toHaveLength(31);
    expect(cells.find((c) => c!.date === '2026-12-02')!.state).toBe('all');
    expect(cells.find((c) => c!.date === '2026-12-03')!.state).toBe('partial');
    expect(monthGrid(2026, 11, v.state.habits, v.state.marks).flat().every((c) => c === null || c.state === 'none')).toBe(true);
  });
  it('E1-FR4 AC-2: switching months shows days of that month', () => {
    const { store } = app();
    store.selectMonth(2026, 11);
    expect(store.getView().month).toEqual({ year: 2026, month: 11 });
    store.selectMonth(2027, 1);
    expect(store.getView().month).toEqual({ year: 2027, month: 1 });
  });
  it('E1-FR4 AC-3: picking a day in the calendar selects it', () => {
    const { store } = app();
    store.selectDay('2026-12-05');
    expect(store.getView().selectedDay).toBe('2026-12-05');
  });
  it('E1-FR4 AC-4: streak counts scheduled days in a row, today unmarked does not reset', () => {
    const { clock, store } = app('2026-12-08');
    store.createHabit('A', 'daily');
    clock.set(TODAY);
    for (const d of ['2026-12-10', '2026-12-11', '2026-12-12']) store.markDone('h1', d);
    const v = store.getView();
    expect(currentStreak(v.state.habits[0]!, v.state.marks, TODAY)).toBe(3);
    store.markDone('h1', TODAY);
    const w = store.getView();
    expect(currentStreak(w.state.habits[0]!, w.state.marks, TODAY)).toBe(4);
  });
  it('E1-FR4 AC-4: a skipped scheduled day breaks the streak', () => {
    const { clock, store } = app('2026-12-08');
    store.createHabit('A', 'daily');
    clock.set(TODAY);
    store.markDone('h1', '2026-12-10');
    store.markDone('h1', TODAY);
    const v = store.getView();
    expect(currentStreak(v.state.habits[0]!, v.state.marks, TODAY)).toBe(1);
  });
  it('E1-FR4 AC-5: no marks gives an empty history and streak 0', () => {
    const { store } = app();
    store.createHabit('A', 'daily');
    const v = store.getView();
    expect(v.state.marks).toHaveLength(0);
    expect(currentStreak(v.state.habits[0]!, v.state.marks, TODAY)).toBe(0);
  });
});
