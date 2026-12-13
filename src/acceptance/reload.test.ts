import { describe, expect, it } from 'vitest';
import { currentStreak, dayState } from '../domain/history';
import { zodiacSign } from '../domain/profile';
import { FixedClock } from '../state/clock';
import { LocalStorageStorage, STORAGE_KEY, type KeyValueStore } from '../state/localStorageStorage';
import { createStore } from '../state/store';

class FakeKv implements KeyValueStore {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const boot = (kv: KeyValueStore, today: string) =>
  createStore({ clock: new FixedClock(today), storage: new LocalStorageStorage(kv) });

describe('"Как проверить" with reload (ADR-002, T12)', () => {
  it('profile, habit, marks and streak survive a reload', () => {
    const kv = new FakeKv();
    const first = boot(kv, '2026-12-10');
    first.saveProfile('1990-05-15', ['наука', 'спорт']);
    first.createHabit('Зарядка', 'daily');
    first.createHabit('Бег', [1, 3, 5]);

    const clockDay = '2026-12-13';
    const session = boot(kv, clockDay);
    session.markDone('h1', '2026-12-11');
    session.markDone('h1', '2026-12-12');
    session.markDone('h1', clockDay);
    session.selectDay('2026-12-12');
    const before = session.getView();

    const reloaded = boot(kv, clockDay);
    const after = reloaded.getView();

    expect(after.state).toEqual(before.state);
    expect(after.state.profile).toEqual({ birthDate: '1990-05-15', interests: ['наука', 'спорт'] });
    expect(zodiacSign(after.state.profile!.birthDate)).toBe('Телец');
    expect(after.state.habits.map((h) => h.title)).toEqual(['Зарядка', 'Бег']);
    expect(after.state.marks).toHaveLength(3);
    expect(currentStreak(after.state.habits[0]!, after.state.marks, clockDay)).toBe(3);
    expect(dayState(after.state.habits, after.state.marks, '2026-12-12')).toBe('all');
  });

  it('data is saved after each command, without any explicit flush', () => {
    const kv = new FakeKv();
    const s = boot(kv, '2026-12-13');
    expect(kv.data.has(STORAGE_KEY)).toBe(false);
    s.createHabit('A', 'daily');
    expect(JSON.parse(kv.data.get(STORAGE_KEY)!).state.habits).toHaveLength(1);
    s.markDone('h1', '2026-12-13');
    expect(JSON.parse(kv.data.get(STORAGE_KEY)!).state.marks).toHaveLength(1);
  });

  it('a corrupted storage does not break startup; the session works and overwrites it', () => {
    const kv = new FakeKv();
    kv.data.set(STORAGE_KEY, '{broken');
    const s = boot(kv, '2026-12-13');
    expect(s.getView().state).toEqual({ habits: [], marks: [] });
    expect(s.createHabit('A', 'daily').ok).toBe(true);
    expect(boot(kv, '2026-12-13').getView().state.habits).toHaveLength(1);
  });

  it('a storage that rejects writes does not break the session', () => {
    const kv: KeyValueStore = {
      getItem: () => null,
      setItem() {
        throw new Error('quota');
      },
    };
    const s = boot(kv, '2026-12-13');
    expect(s.createHabit('A', 'daily').ok).toBe(true);
    expect(s.markDone('h1', '2026-12-13').ok).toBe(true);
    expect(s.getView().state.marks).toHaveLength(1);
  });
});
