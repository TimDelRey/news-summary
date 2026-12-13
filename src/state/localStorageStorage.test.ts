import { describe, expect, it } from 'vitest';
import { LocalStorageStorage, STORAGE_KEY, type KeyValueStore } from './localStorageStorage';
import { emptyState, type AppState } from './storage';

class FakeKv implements KeyValueStore {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const sample: AppState = {
  profile: { birthDate: '1990-05-15', interests: ['наука', 'спорт'] },
  habits: [
    { id: 'h1', title: 'Зарядка', schedule: 'daily', createdOn: '2026-12-10' },
    { id: 'h2', title: 'Бег', schedule: [1, 3, 5], createdOn: '2026-12-11' },
  ],
  marks: [{ habitId: 'h1', date: '2026-12-11' }],
};

describe('LocalStorageStorage (ADR-002, S-5.1)', () => {
  it('uses key personal-calendar:state and format {version:1, state}', () => {
    const kv = new FakeKv();
    new LocalStorageStorage(kv).save(sample);
    expect(STORAGE_KEY).toBe('personal-calendar:state');
    expect(JSON.parse(kv.data.get('personal-calendar:state')!)).toEqual({ version: 1, state: sample });
  });
  it('round-trips through two instances over the same store', () => {
    const kv = new FakeKv();
    new LocalStorageStorage(kv).save(sample);
    expect(new LocalStorageStorage(kv).load()).toEqual(sample);
  });
  it('round-trips a state without profile', () => {
    const kv = new FakeKv();
    new LocalStorageStorage(kv).save(emptyState());
    expect(new LocalStorageStorage(kv).load()).toEqual(emptyState());
  });
});

describe('LocalStorageStorage resilience (S-5.2)', () => {
  const load = (raw: string | null) => {
    const kv = new FakeKv();
    if (raw !== null) kv.data.set(STORAGE_KEY, raw);
    return new LocalStorageStorage(kv).load();
  };

  it('missing key gives the empty state', () => {
    expect(load(null)).toEqual(emptyState());
  });
  it('empty string gives the empty state', () => {
    expect(load('')).toEqual(emptyState());
  });
  it('broken JSON gives the empty state', () => {
    expect(load('{not json')).toEqual(emptyState());
  });
  it('unknown version gives the empty state', () => {
    expect(load(JSON.stringify({ version: 2, state: sample }))).toEqual(emptyState());
  });
  it('wrong shape gives the empty state', () => {
    expect(load('null')).toEqual(emptyState());
    expect(load('[]')).toEqual(emptyState());
    expect(load(JSON.stringify({ version: 1 }))).toEqual(emptyState());
    expect(load(JSON.stringify({ version: 1, state: { habits: 'x', marks: [] } }))).toEqual(emptyState());
    expect(load(JSON.stringify({ version: 1, state: { habits: [{ id: 1 }], marks: [] } }))).toEqual(emptyState());
    expect(
      load(JSON.stringify({ version: 1, state: { habits: [], marks: [{ habitId: 'h', date: '2026-02-30' }] } })),
    ).toEqual(emptyState());
    expect(
      load(JSON.stringify({ version: 1, state: { profile: { birthDate: 'x', interests: [] }, habits: [], marks: [] } })),
    ).toEqual(emptyState());
  });
  it('getItem that throws gives the empty state', () => {
    const kv: KeyValueStore = {
      getItem() {
        throw new Error('denied');
      },
      setItem() {},
    };
    expect(new LocalStorageStorage(kv).load()).toEqual(emptyState());
  });
  it('setItem that throws does not propagate', () => {
    const kv: KeyValueStore = {
      getItem: () => null,
      setItem() {
        throw new Error('quota');
      },
    };
    expect(() => new LocalStorageStorage(kv).save(sample)).not.toThrow();
  });
});
