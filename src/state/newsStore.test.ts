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

describe('store.hideNews / restoreNews / resetAdaptation', () => {
  it('hides a news once and notifies (FR12 AC-2)', () => {
    const store = boot(new FakeKv());
    let calls = 0;
    store.subscribe(() => (calls += 1));
    store.hideNews('n1');
    store.hideNews('n1');
    store.hideNews('');
    expect(store.getView().state.hiddenNews).toEqual(['n1']);
    expect(calls).toBe(1);
  });
  it('restore returns the news and drops the empty list (FR12 AC-3)', () => {
    const store = boot(new FakeKv());
    store.hideNews('n1');
    store.hideNews('n2');
    store.restoreNews('n1');
    expect(store.getView().state.hiddenNews).toEqual(['n2']);
    store.restoreNews('n2');
    store.restoreNews('n2');
    expect(store.getView().state.hiddenNews).toBeUndefined();
  });
  it('reset removes hidden news only, keeps profile, habits and spreads (FR13 AC-1, AC-2)', () => {
    const store = boot(new FakeKv());
    store.saveProfile('1990-05-15', ['наука']);
    store.createHabit('Бег', 'daily');
    store.hideNews('n1');
    expect(store.resetAdaptation()).toBe(true);
    const { state } = store.getView();
    expect(state.hiddenNews).toBeUndefined();
    expect(state.profile?.interests).toEqual(['наука']);
    expect(state.habits).toHaveLength(1);
  });
  it('reset with nothing to reset reports false and changes nothing (FR13 AC-3)', () => {
    const store = boot(new FakeKv());
    let calls = 0;
    store.subscribe(() => (calls += 1));
    expect(store.resetAdaptation()).toBe(false);
    expect(calls).toBe(0);
  });
});

describe('hidden news survive a reload (ADR-002 amendment 3)', () => {
  it('restores hidden news; restore and reset persist too (FR12 AC-7, FR13 AC-4)', () => {
    const kv = new FakeKv();
    const first = boot(kv);
    first.hideNews('n1');
    first.hideNews('n2');
    expect(boot(kv).getView().state.hiddenNews).toEqual(['n1', 'n2']);
    boot(kv).restoreNews('n1');
    expect(boot(kv).getView().state.hiddenNews).toEqual(['n2']);
    boot(kv).resetAdaptation();
    expect(boot(kv).getView().state.hiddenNews).toBeUndefined();
  });
  it('drops broken entries but keeps the rest; old data without the field loads unchanged', () => {
    const kv = new FakeKv();
    kv.data.set(
      STORAGE_KEY,
      JSON.stringify({ version: 1, state: { habits: [], marks: [], hiddenNews: ['a', 5, 'a', ''] } }),
    );
    expect(boot(kv).getView().state.hiddenNews).toEqual(['a']);
    kv.data.set(STORAGE_KEY, JSON.stringify({ version: 1, state: { habits: [], marks: [] } }));
    expect(boot(kv).getView().state).toEqual({ habits: [], marks: [] });
  });
  it('ignores legacy likedNews without error and drops it on the next save (ADR-002 rule 19)', () => {
    const kv = new FakeKv();
    kv.data.set(
      STORAGE_KEY,
      JSON.stringify({ version: 1, state: { habits: [], marks: [], profile: { birthDate: '1990-05-15', interests: ['наука'] }, likedNews: ['a', 'b'] } }),
    );
    const store = boot(kv);
    const { state } = store.getView();
    expect(state).toEqual({ habits: [], marks: [], profile: { birthDate: '1990-05-15', interests: ['наука'] } });
    store.hideNews('n1');
    expect(JSON.parse(kv.data.get(STORAGE_KEY)!).state.likedNews).toBeUndefined();
  });
});

describe('StaticNewsSource', () => {
  it('resolves the fixed set', async () => {
    const items = [{ id: 'a', title: 't', source: 's', publishedAt: '2026-12-10', url: 'https://example.org', tags: ['наука'] }];
    await expect(new StaticNewsSource(items).load()).resolves.toEqual(items);
  });
});
