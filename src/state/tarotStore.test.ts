import { describe, expect, it } from 'vitest';
import { FixedClock } from './clock';
import { LocalStorageStorage, STORAGE_KEY, type KeyValueStore } from './localStorageStorage';
import { SequenceRandom } from './random';
import { createStore } from './store';

class FakeKv implements KeyValueStore {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const TODAY = '2026-12-13';
const rolls = (...values: number[]) => new SequenceRandom(values.flatMap((v) => [Math.floor(v / 10), v % 10]));

const boot = (kv: KeyValueStore, values: number[] = [], today = TODAY) =>
  createStore({ clock: new FixedClock(today), storage: new LocalStorageStorage(kv), random: rolls(...values) });

describe('store.rollTarot (E1-FR6)', () => {
  it('draws up to four cards today and then refuses', () => {
    const store = boot(new FakeKv(), [5, 17, 78, 40, 2]);
    for (const expected of [5, 17, 78, 40]) {
      const result = store.rollTarot(TODAY);
      expect(result).toEqual({ ok: true, value: expected });
    }
    expect(store.rollTarot(TODAY)).toEqual({ ok: false, error: 'TAROT_SPREAD_COMPLETE' });
    expect(store.getView().state.spreads).toEqual([{ date: TODAY, rolls: [5, 17, 78, 40] }]);
  });
  it('refuses future and past days without changing state', () => {
    const store = boot(new FakeKv(), [5]);
    expect(store.rollTarot('2026-12-14')).toEqual({ ok: false, error: 'TAROT_FUTURE_DAY' });
    expect(store.rollTarot('2026-12-12')).toEqual({ ok: false, error: 'TAROT_PAST_DAY' });
    expect(store.getView().state.spreads).toBeUndefined();
  });
  it('rerolls duplicates inside one spread', () => {
    const store = boot(new FakeKv(), [5, 5, 6]);
    store.rollTarot(TODAY);
    expect(store.rollTarot(TODAY)).toEqual({ ok: true, value: 6 });
  });
});

describe('spreads survive a reload (ADR-002 amendment 1)', () => {
  it('restores the spread and refuses a new start on the same day', () => {
    const kv = new FakeKv();
    const first = boot(kv, [5, 17, 78]);
    first.saveProfile('1990-05-15', []);
    for (let i = 0; i < 3; i += 1) first.rollTarot(TODAY);
    const second = boot(kv, [40]);
    expect(second.getView().state.spreads).toEqual([{ date: TODAY, rolls: [5, 17, 78] }]);
    expect(second.getView().state.profile?.birthDate).toBe('1990-05-15');
    expect(second.rollTarot(TODAY)).toEqual({ ok: true, value: 40 });
    expect(boot(kv).rollTarot(TODAY)).toEqual({ ok: false, error: 'TAROT_SPREAD_COMPLETE' });
  });
  it('a past spread is kept for viewing and cannot be extended after midnight', () => {
    const kv = new FakeKv();
    const first = boot(kv, [5]);
    first.rollTarot(TODAY);
    const next = boot(kv, [6], '2026-12-14');
    expect(next.getView().state.spreads).toEqual([{ date: TODAY, rolls: [5] }]);
    expect(next.rollTarot(TODAY)).toEqual({ ok: false, error: 'TAROT_PAST_DAY' });
  });
  it('drops a broken spread but keeps profile, habits and marks', () => {
    const kv = new FakeKv();
    kv.data.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: {
          profile: { birthDate: '1990-05-15', interests: [] },
          habits: [{ id: 'h1', title: 'Бег', schedule: 'daily', createdOn: '2026-12-10' }],
          marks: [],
          spreads: [{ date: TODAY, rolls: [1, 1] }, { date: '2026-12-12', rolls: [7] }],
        },
      }),
    );
    const state = boot(kv).getView().state;
    expect(state.habits).toHaveLength(1);
    expect(state.profile?.birthDate).toBe('1990-05-15');
    expect(state.spreads).toEqual([{ date: '2026-12-12', rolls: [7] }]);
  });
  it('loads old data without spreads unchanged', () => {
    const kv = new FakeKv();
    kv.data.set(STORAGE_KEY, JSON.stringify({ version: 1, state: { habits: [], marks: [] } }));
    expect(boot(kv).getView().state).toEqual({ habits: [], marks: [] });
  });
});
