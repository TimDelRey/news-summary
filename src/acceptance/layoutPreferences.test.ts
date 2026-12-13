import { describe, expect, it } from 'vitest';
import { cellsFor, moveCell } from '../domain/dashboardLayout';
import { LocalStorageStorage, STORAGE_KEY, type KeyValueStore } from '../state/localStorageStorage';
import { createStore } from '../state/store';

function boot() {
  const values = new Map<string, string>();
  const kv: KeyValueStore = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
  };
  return {
    kv,
    start: () => createStore({ storage: new LocalStorageStorage(kv), clock: { today: () => '2026-12-13' } }),
  };
}

describe('page tiles', () => {
  it('swaps occupied cells and persists empty positions only after save', () => {
    const { start } = boot();
    const store = start();
    const initial = cellsFor();
    const swapped = moveCell(initial, 0, 3);
    const draft = moveCell(swapped, 3, 5);
    expect(initial).toEqual(['news', 'habits', 'calendar', 'horoscope', 'tarot', null]);
    expect(draft).toEqual(['horoscope', 'habits', 'calendar', null, 'tarot', 'news']);
    expect(start().getView().state.tileLayout).toBeUndefined();
    store.saveTileLayout(draft);
    expect(cellsFor(start().getView().state.tileLayout)).toEqual(draft);
    expect(moveCell(draft, 3, 1)).toBe(draft);
  });

  it('allows an empty page and restores the default layout without clearing other state', () => {
    const { start } = boot();
    const store = start();
    store.saveProfile('1990-05-15', ['наука']);
    store.createHabit('Прогулка', 'daily');
    store.hideNews('article', ['наука']);
    store.saveTileLayout(cellsFor().map(() => null));
    const before = start().getView().state;
    expect(before.tileLayout?.every((tile) => !tile.visible)).toBe(true);
    const reopened = start();
    reopened.resetTileLayout();
    const { tileLayout, ...unrelated } = before;
    expect(start().getView().state).toEqual(unrelated);
  });

  it('preserves preferences when recovering duplicate or unknown tiles and adds missing tiles', () => {
    const { start, kv } = boot();
    kv.setItem(STORAGE_KEY, JSON.stringify({ version: 1, state: {
      habits: [], marks: [],
      tileLayout: [{ id: 'news', visible: false }, { id: 'news', visible: true }, { id: 'unknown', visible: true }],
    } }));
    expect(cellsFor(start().getView().state.tileLayout)).toEqual([
      'habits', 'calendar', 'horoscope', 'tarot', null, null,
    ]);
  });
  it('loads previous linear layouts in order and recovers conflicting cell assignments', () => {
    const { start, kv } = boot();
    const tileLayout = [
      { id: 'news', visible: true },
      { id: 'tarot', visible: true, cell: 5 },
      { id: 'habits', visible: false },
      { id: 'calendar', visible: true, cell: 5 },
      { id: 'horoscope', visible: true, cell: 19 },
    ];
    kv.setItem(STORAGE_KEY, JSON.stringify({ version: 1, state: { habits: [], marks: [], tileLayout } }));
    expect(cellsFor(start().getView().state.tileLayout)).toEqual([
      'news', 'calendar', 'horoscope', null, null, 'tarot',
    ]);
  });
});
