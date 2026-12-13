import { describe, expect, it } from 'vitest';
import { FixedClock } from '../state/clock';
import { InMemoryStorage } from '../state/storage';
import { createStore } from '../state/store';
import dayListSource from './dayList.ts?raw';
import tarotTileSource from './tarotTile.ts?raw';
import { DayMessage } from './dayMessage';
import { MESSAGES } from './messages';

describe('DayMessage (QA: stale "future days" message)', () => {
  it('shows the message on the day it was produced', () => {
    const m = new DayMessage();
    m.set(MESSAGES.FUTURE_DAY, '2026-12-14');
    expect(m.get('2026-12-14')).toBe(MESSAGES.FUTURE_DAY);
  });
  it('is reset when the selected day changes', () => {
    const m = new DayMessage();
    m.set(MESSAGES.FUTURE_DAY, '2026-12-14');
    expect(m.get('2026-12-12')).toBe('');
    expect(m.get('2026-12-14')).toBe('');
  });
  it('is reset by a successful mark', () => {
    const m = new DayMessage();
    m.set(MESSAGES.FUTURE_DAY, '2026-12-14');
    m.clear();
    expect(m.get('2026-12-14')).toBe('');
  });
  it('follows the store: a rejected future mark, then switching to a past day clears the text', () => {
    const store = createStore({ clock: new FixedClock('2026-12-13'), storage: new InMemoryStorage() });
    store.createHabit('A', 'daily');
    const m = new DayMessage();

    store.selectDay('2026-12-14');
    const rejected = store.markDone('h1', store.getView().selectedDay);
    if (rejected.ok) throw new Error('future mark must be rejected');
    m.set(MESSAGES[rejected.error], store.getView().selectedDay);
    expect(m.get(store.getView().selectedDay)).toBe('Будущие дни отмечать нельзя.');

    store.selectDay('2026-12-13');
    expect(m.get(store.getView().selectedDay)).toBe('');
  });
  it('the day list tile reads its message through DayMessage keyed by the selected day', () => {
    expect(dayListSource).toContain('new DayMessage()');
    expect(dayListSource).toContain('message.get(selectedDay)');
    expect(dayListSource).toContain('message.set(MESSAGES[result.error], selectedDay)');
    expect(dayListSource).toContain('message.clear()');
  });
});

describe('DayMessage in the tarot tile (stale TAROT_* messages)', () => {
  it('follows the store: a rejected roll on the full spread, then another day clears the text', () => {
    const store = createStore({ clock: new FixedClock('2026-12-13'), storage: new InMemoryStorage() });
    for (let i = 0; i < 4; i += 1) store.rollTarot('2026-12-13');
    const m = new DayMessage();

    const rejected = store.rollTarot('2026-12-13');
    if (rejected.ok) throw new Error('fifth roll must be rejected');
    expect(rejected.error).toBe('TAROT_SPREAD_COMPLETE');
    m.set(MESSAGES[rejected.error], store.getView().selectedDay);
    expect(m.get(store.getView().selectedDay)).toBe(MESSAGES.TAROT_SPREAD_COMPLETE);

    store.selectDay('2026-12-12');
    expect(m.get(store.getView().selectedDay)).toBe('');
    store.selectDay('2026-12-13');
    expect(m.get(store.getView().selectedDay)).toBe('');
  });
  it('the tarot tile reads its message through DayMessage keyed by the selected day', () => {
    expect(tarotTileSource).toContain('new DayMessage()');
    expect(tarotTileSource).toContain('message.get(selectedDay)');
    expect(tarotTileSource).toContain('message.set(MESSAGES[result.error], selectedDay)');
    expect(tarotTileSource).toContain('message.clear()');
    expect(tarotTileSource).not.toMatch(/let message = ''/);
  });
});
