import { describe, expect, it } from 'vitest';
import { FixedClock } from './clock';
import { LocalStorageStorage, STORAGE_KEY, type KeyValueStore } from './localStorageStorage';
import { StaticNewsSource } from './newsSource';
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

const boot = (kv: KeyValueStore) =>
  createStore({ clock: new FixedClock('2026-12-13'), storage: new LocalStorageStorage(kv) });

describe('store.likeNews / resetAdaptation', () => {
  it('records a like once per news and notifies', () => {
    const store = boot(new FakeKv());
    let calls = 0;
    store.subscribe(() => (calls += 1));
    store.likeNews('n1');
    store.likeNews('n1');
    store.likeNews('');
    expect(store.getView().state.likedNews).toEqual(['n1']);
    expect(calls).toBe(1);
  });
  it('reset removes likes only, keeps profile, habits and spreads (FR10 AC-1, AC-2)', () => {
    const store = boot(new FakeKv());
    store.saveProfile('1990-05-15', ['наука']);
    store.createHabit('Бег', 'daily');
    store.likeNews('n1');
    expect(store.resetAdaptation()).toBe(true);
    const { state } = store.getView();
    expect(state.likedNews).toBeUndefined();
    expect(state.profile?.interests).toEqual(['наука']);
    expect(state.habits).toHaveLength(1);
  });
  it('reset with nothing to reset reports false and changes nothing (FR10 AC-3)', () => {
    const store = boot(new FakeKv());
    let calls = 0;
    store.subscribe(() => (calls += 1));
    expect(store.resetAdaptation()).toBe(false);
    expect(calls).toBe(0);
  });
});

describe('likes survive a reload (ADR-002 amendment 2)', () => {
  it('restores likes and a reset persists too', () => {
    const kv = new FakeKv();
    const first = boot(kv);
    first.likeNews('n1');
    first.likeNews('n2');
    expect(boot(kv).getView().state.likedNews).toEqual(['n1', 'n2']);
    boot(kv).resetAdaptation();
    expect(boot(kv).getView().state.likedNews).toBeUndefined();
  });
  it('drops broken likes but keeps the rest; old data without likes loads unchanged', () => {
    const kv = new FakeKv();
    kv.data.set(
      STORAGE_KEY,
      JSON.stringify({ version: 1, state: { habits: [], marks: [], likedNews: ['a', 5, 'a', ''] } }),
    );
    expect(boot(kv).getView().state.likedNews).toEqual(['a']);
    kv.data.set(STORAGE_KEY, JSON.stringify({ version: 1, state: { habits: [], marks: [] } }));
    expect(boot(kv).getView().state).toEqual({ habits: [], marks: [] });
  });
});

describe('StaticNewsSource', () => {
  it('resolves the fixed set', async () => {
    const items = [{ id: 'a', title: 't', source: 's', publishedAt: '2026-12-10', url: 'https://example.org', tags: ['наука'] }];
    await expect(new StaticNewsSource(items).load()).resolves.toEqual(items);
  });
});
