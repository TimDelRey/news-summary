import { describe, expect, it } from 'vitest';
import { FixedClock } from './clock';
import { InMemoryStorage, type AppState, type StoragePort } from './storage';
import { createStore } from './store';

const TODAY = '2026-12-13';

function setup(initial?: AppState) {
  const clock = new FixedClock(TODAY);
  const storage = new InMemoryStorage(initial);
  const store = createStore({ clock, storage });
  return { clock, storage, store };
}

class SpyStorage implements StoragePort {
  saves = 0;
  constructor(private inner: StoragePort) {}
  load() {
    return this.inner.load();
  }
  save(s: AppState) {
    this.saves += 1;
    this.inner.save(s);
  }
}

describe('initial view', () => {
  it('empty state: no profile, no habits, today selected, current month', () => {
    const { store } = setup();
    const v = store.getView();
    expect(v.state).toEqual({ habits: [], marks: [] });
    expect(v.selectedDay).toBe(TODAY);
    expect(v.month).toEqual({ year: 2026, month: 12 });
    expect(v.today).toBe(TODAY);
  });
});

describe('saveProfile', () => {
  it('saves a valid profile with interests', () => {
    const { store } = setup();
    expect(store.saveProfile('1990-05-15', ['наука', 'спорт']).ok).toBe(true);
    expect(store.getView().state.profile).toEqual({ birthDate: '1990-05-15', interests: ['наука', 'спорт'] });
  });
  it('rejects a future date and leaves state and storage untouched', () => {
    const spy = new SpyStorage(new InMemoryStorage());
    const store = createStore({ clock: new FixedClock(TODAY), storage: spy });
    expect(store.saveProfile('2026-12-14', [])).toEqual({ ok: false, error: 'FUTURE_DATE' });
    expect(store.getView().state.profile).toBeUndefined();
    expect(spy.saves).toBe(0);
  });
  it('rejects a nonexistent date', () => {
    const { store } = setup();
    expect(store.saveProfile('2000-02-30', [])).toEqual({ ok: false, error: 'NONEXISTENT_DATE' });
  });
  it('replaces the previous profile', () => {
    const { store } = setup();
    store.saveProfile('1990-05-15', ['наука']);
    store.saveProfile('1985-01-01', ['спорт']);
    expect(store.getView().state.profile).toEqual({ birthDate: '1985-01-01', interests: ['спорт'] });
  });
  it('keeps only known topics', () => {
    const { store } = setup();
    store.saveProfile('1990-05-15', ['наука', 'выдумка']);
    expect(store.getView().state.profile!.interests).toEqual(['наука']);
  });
});

describe('createHabit', () => {
  it('creates a daily habit with createdOn = today', () => {
    const { store } = setup();
    const r = store.createHabit('Зарядка', 'daily');
    expect(r.ok).toBe(true);
    expect(store.getView().state.habits).toEqual([
      { id: 'h1', title: 'Зарядка', schedule: 'daily', createdOn: TODAY },
    ]);
  });
  it('creates a weekday habit with normalized weekdays', () => {
    const { store } = setup();
    store.createHabit('Бег', [5, 1, 3, 3]);
    expect(store.getView().state.habits[0]!.schedule).toEqual([1, 3, 5]);
  });
  it('rejects an empty title with EMPTY_TITLE', () => {
    const { store } = setup();
    expect(store.createHabit('  ', 'daily')).toEqual({ ok: false, error: 'EMPTY_TITLE' });
    expect(store.getView().state.habits).toEqual([]);
  });
  it('gives unique ids even after reload', () => {
    const { storage, store } = setup();
    store.createHabit('A', 'daily');
    store.createHabit('B', 'daily');
    const again = createStore({ clock: new FixedClock(TODAY), storage });
    again.createHabit('C', 'daily');
    const ids = again.getView().state.habits.map((h) => h.id);
    expect(new Set(ids).size).toBe(3);
  });
});

describe('markDone', () => {
  it('marks today', () => {
    const { store } = setup();
    store.createHabit('A', 'daily');
    expect(store.markDone('h1', TODAY).ok).toBe(true);
    expect(store.getView().state.marks).toEqual([{ habitId: 'h1', date: TODAY }]);
  });
  it('marks a past scheduled day only for that day', () => {
    const { clock, store } = setup();
    clock.set('2026-12-10');
    store.createHabit('A', 'daily');
    clock.set(TODAY);
    store.markDone('h1', '2026-12-11');
    expect(store.getView().state.marks).toEqual([{ habitId: 'h1', date: '2026-12-11' }]);
  });
  it('rejects a future day with FUTURE_DAY and does not save', () => {
    const spy = new SpyStorage(new InMemoryStorage());
    const store = createStore({ clock: new FixedClock(TODAY), storage: spy });
    store.createHabit('A', 'daily');
    const before = spy.saves;
    expect(store.markDone('h1', '2026-12-14')).toEqual({ ok: false, error: 'FUTURE_DAY' });
    expect(store.getView().state.marks).toEqual([]);
    expect(spy.saves).toBe(before);
  });
  it('rejects an unscheduled day with NOT_SCHEDULED', () => {
    const { store } = setup();
    store.createHabit('A', 'daily');
    expect(store.markDone('h1', '2026-12-12')).toEqual({ ok: false, error: 'NOT_SCHEDULED' });
  });
  it('rejects an unknown habit', () => {
    const { store } = setup();
    expect(store.markDone('nope', TODAY).ok).toBe(false);
  });
  it('is idempotent', () => {
    const { store } = setup();
    store.createHabit('A', 'daily');
    store.markDone('h1', TODAY);
    store.markDone('h1', TODAY);
    expect(store.getView().state.marks).toHaveLength(1);
  });
});

describe('selectDay / selectMonth', () => {
  it('selectDay changes the selected day and does not touch storage', () => {
    const spy = new SpyStorage(new InMemoryStorage());
    const store = createStore({ clock: new FixedClock(TODAY), storage: spy });
    store.selectDay('2026-12-01');
    expect(store.getView().selectedDay).toBe('2026-12-01');
    expect(spy.saves).toBe(0);
  });
  it('selectDay ignores invalid dates', () => {
    const { store } = setup();
    store.selectDay('2026-02-30');
    expect(store.getView().selectedDay).toBe(TODAY);
  });
  it('selectDay also moves the calendar month', () => {
    const { store } = setup();
    store.selectDay('2026-10-05');
    expect(store.getView().month).toEqual({ year: 2026, month: 10 });
  });
  it('selectMonth wraps over year boundaries', () => {
    const { store } = setup();
    store.selectMonth(2027, 0);
    expect(store.getView().month).toEqual({ year: 2026, month: 12 });
    store.selectMonth(2026, 13);
    expect(store.getView().month).toEqual({ year: 2027, month: 1 });
  });
});

describe('persistence through StoragePort', () => {
  it('saves after every state-changing command', () => {
    const spy = new SpyStorage(new InMemoryStorage());
    const store = createStore({ clock: new FixedClock(TODAY), storage: spy });
    store.saveProfile('1990-05-15', []);
    store.createHabit('A', 'daily');
    store.markDone('h1', TODAY);
    expect(spy.saves).toBe(3);
  });
  it('a new store over the same storage sees previous data', () => {
    const { storage, store } = setup();
    store.saveProfile('1990-05-15', ['наука']);
    store.createHabit('A', 'daily');
    store.markDone('h1', TODAY);
    const again = createStore({ clock: new FixedClock(TODAY), storage });
    expect(again.getView().state).toEqual(store.getView().state);
  });
});

describe('subscribe', () => {
  it('notifies on changes and stops after unsubscribe', () => {
    const { store } = setup();
    let calls = 0;
    const off = store.subscribe(() => (calls += 1));
    store.createHabit('A', 'daily');
    store.selectDay('2026-12-01');
    expect(calls).toBe(2);
    off();
    store.selectDay('2026-12-02');
    expect(calls).toBe(2);
  });
});
