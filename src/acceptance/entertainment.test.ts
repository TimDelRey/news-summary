import { describe, expect, it } from 'vitest';
import { TAROT_CARDS } from '../content/tarotCards';
import { addDays } from '../domain/dates';
import { horoscopeState } from '../domain/horoscope';
import { findSpread, tarotTileState } from '../domain/tarot';
import { FixedClock } from '../state/clock';
import { LocalStorageStorage, type KeyValueStore } from '../state/localStorageStorage';
import { SequenceRandom } from '../state/random';
import { createStore } from '../state/store';
import horoscopeTileSource from '../ui/horoscopeTile.ts?raw';
import tarotTileSource from '../ui/tarotTile.ts?raw';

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
const digits = (...values: number[]) => values.flatMap((v) => [Math.floor((v % 100) / 10), v % 10]);

function boot(kv: KeyValueStore, rolls: number[] = [], today = TODAY) {
  return createStore({
    clock: new FixedClock(today),
    storage: new LocalStorageStorage(kv),
    random: new SequenceRandom(digits(...rolls)),
  });
}

const tile = (store: ReturnType<typeof boot>, day = TODAY) => {
  const v = store.getView();
  return tarotTileState(findSpread(v.state.spreads, day), day, v.today);
};

describe('E1-FR5 horoscope and install', () => {
  const view = (birth: string | undefined, day: string) => horoscopeState(birth, day);

  it('E1-FR5 AC-1: with a birth date, the sign horoscope and an install are shown for the day', () => {
    const s = view('1990-05-15', TODAY);
    expect(s.kind).toBe('ready');
    if (s.kind === 'ready') {
      expect(s.sign).toBe('Телец');
      expect(s.horoscope).toBeTruthy();
      expect(s.install).toBeTruthy();
    }
  });
  it('E1-FR5 AC-2: the same sign and day always give the same texts, also after a reload', () => {
    const kv = new FakeKv();
    boot(kv).saveProfile('1990-05-15', []);
    const first = view(boot(kv).getView().state.profile!.birthDate, TODAY);
    const second = view(boot(kv).getView().state.profile!.birthDate, TODAY);
    expect(second).toEqual(first);
  });
  it('E1-FR5 AC-3: other days give other texts', () => {
    const a = view('1990-05-15', TODAY);
    const b = view('1990-05-15', addDays(TODAY, 1));
    if (a.kind !== 'ready' || b.kind !== 'ready') throw new Error('unexpected');
    expect(b.horoscope).not.toBe(a.horoscope);
    expect(b.install).not.toBe(a.install);
  });
  it('E1-FR5 AC-4: no birth date means neither horoscope nor install', () => {
    expect(view(undefined, TODAY)).toEqual({ kind: 'no-profile' });
  });
  it('E1-FR5 AC-5 / E1-BR2: the horoscope tile renders the entertainment label', () => {
    const src = horoscopeTileSource;
    expect(src).toContain("h('h3', {}, 'Гороскоп', ' ', horoscopeLabelVisible() ? entertainmentBadge() : null)");
    expect(src).toContain("h('h3', {}, 'Установка дня', ' ', installLabelVisible() ? entertainmentBadge() : null)");
    expect(src.match(/entertainmentBadge\(\)/g)).toHaveLength(2);
  });
  it('E1-BR2 / E1-NFR2 v3: the horoscope and install labels do not depend on the profile', () => {
    expect(horoscopeTileSource).not.toContain("h2', {}, 'Гороскоп и установка', ' '");
    expect(horoscopeTileSource).not.toContain('ready ? entertainmentBadge');
    expect(horoscopeTileSource).toContain('install-no-profile');
  });
});

describe('E1-FR6 tarot', () => {
  it('E1-FR6 AC-1: today without a spread shows no card and invites to roll', () => {
    const t = tile(boot(new FakeKv()));
    expect(t.kind).toBe('today-empty');
    expect('cards' in t).toBe(false);
  });
  it('E1-FR6 AC-2: a card appears only after a roll, with its name and roll number', () => {
    const store = boot(new FakeKv(), [17]);
    expect(store.getView().state.spreads).toBeUndefined();
    store.rollTarot(TODAY);
    const t = tile(store);
    if (t.kind !== 'today-drawing') throw new Error(t.kind);
    expect(t.cards).toHaveLength(1);
    expect(t.cards[0]!.roll).toBe(17);
    expect(t.cards[0]!.name).toBe(TAROT_CARDS[16]!.name);
  });
  it('E1-FR6 AC-3: three rolls give three different cards; 79-100 and duplicates are rerolled; 1 and 78 are reachable', () => {
    const store = boot(new FakeKv(), [1, 100, 79, 1, 78, 99, 78, 40]);
    for (let i = 0; i < 3; i += 1) store.rollTarot(TODAY);
    expect(findSpread(store.getView().state.spreads, TODAY)!.rolls).toEqual([1, 78, 40]);
    const t = tile(store);
    if (t.kind !== 'today-ready') throw new Error(t.kind);
    expect(new Set(t.cards.map((c) => c.name)).size).toBe(3);
  });
  it('E1-FR6 AC-4: the clarifying card is a fourth, different card, only one, also after a reload', () => {
    const kv = new FakeKv();
    const first = boot(kv, [5, 17, 30]);
    for (let i = 0; i < 3; i += 1) first.rollTarot(TODAY);
    const reloaded = boot(kv, [17, 40, 50]);
    expect(tile(reloaded).kind).toBe('today-ready');
    expect(reloaded.rollTarot(TODAY)).toEqual({ ok: true, value: 40 });
    const t = tile(reloaded);
    if (t.kind !== 'today-complete') throw new Error(t.kind);
    expect(t.cards.filter((c) => c.clarifying)).toHaveLength(1);
    expect(new Set(t.cards.map((c) => c.roll)).size).toBe(4);
    expect(reloaded.rollTarot(TODAY)).toEqual({ ok: false, error: 'TAROT_SPREAD_COMPLETE' });
  });
  it('E1-FR6 AC-5: every card of the 78 has a name and a meaning', () => {
    const store = boot(new FakeKv());
    expect(TAROT_CARDS).toHaveLength(78);
    for (let roll = 1; roll <= 78; roll += 1) {
      const t = tarotTileState({ date: TODAY, rolls: [roll] }, TODAY, TODAY);
      if (t.kind !== 'today-drawing') throw new Error(t.kind);
      expect(t.cards[0]!.name).toBeTruthy();
      expect(t.cards[0]!.meaning).toBeTruthy();
    }
    expect(store.getView().today).toBe(TODAY);
  });
  it('E1-FR6 AC-6: the same spread after a return and a reload, and no new spread can be started', () => {
    const kv = new FakeKv();
    const first = boot(kv, [5, 17, 30, 40]);
    for (let i = 0; i < 4; i += 1) first.rollTarot(TODAY);
    const before = tile(first);
    first.selectDay('2026-12-10');
    first.selectDay(TODAY);
    expect(tile(first)).toEqual(before);
    const reloaded = boot(kv, [60]);
    expect(tile(reloaded)).toEqual(before);
    expect(reloaded.rollTarot(TODAY)).toEqual({ ok: false, error: 'TAROT_SPREAD_COMPLETE' });
  });
  it('E1-FR6 AC-7: spreads of different days are independent', () => {
    const kv = new FakeKv();
    const yesterday = boot(kv, [5], '2026-12-12');
    yesterday.rollTarot('2026-12-12');
    const today = boot(kv, [9]);
    today.rollTarot(TODAY);
    const a = tile(today, '2026-12-12');
    const b = tile(today, TODAY);
    if (a.kind !== 'past-spread' || b.kind !== 'today-drawing') throw new Error(`${a.kind} ${b.kind}`);
    expect(a.cards.map((c) => c.roll)).toEqual([5]);
    expect(b.cards.map((c) => c.roll)).toEqual([9]);
  });
  it('E1-FR6 AC-8: a future day cannot start a spread and shows the message', () => {
    const store = boot(new FakeKv(), [5]);
    expect(tile(store, '2026-12-14').kind).toBe('future');
    expect(store.rollTarot('2026-12-14')).toEqual({ ok: false, error: 'TAROT_FUTURE_DAY' });
    expect(store.getView().state.spreads).toBeUndefined();
  });
  it('E1-FR6 AC-9: a past day shows the saved spread or "not made", and cannot be rolled', () => {
    const kv = new FakeKv();
    const s = boot(kv, [5]);
    s.rollTarot(TODAY);
    const next = boot(kv, [6], '2026-12-14');
    expect(tile(next, TODAY).kind).toBe('past-spread');
    expect(tile(next, '2026-12-01').kind).toBe('past-empty');
    expect(next.rollTarot(TODAY)).toEqual({ ok: false, error: 'TAROT_PAST_DAY' });
    expect(next.rollTarot('2026-12-01')).toEqual({ ok: false, error: 'TAROT_PAST_DAY' });
  });
  it('the tarot tile always shows the once-a-day rule hint', () => {
    expect(tarotTileSource).toContain('TAROT_RULE_HINT');
    expect(tarotTileSource).toContain("'data-test': 'tarot-rule-hint'");
    expect(tarotTileSource).toContain('mount(container, title, hint,');
  });
  it('E1-BR2: the tarot tile renders the entertainment label', () => {
    const src = tarotTileSource;
    expect(src).toContain('entertainmentBadge()');
    expect(src).toContain('tarotLabelVisible');
  });
});

describe('"Как проверить": day, horoscope, roll, reload', () => {
  it('keeps profile, habits, marks and the spread after a reload; broken spread does not touch them', () => {
    const kv = new FakeKv();
    const first = boot(kv, [5, 17, 30]);
    first.saveProfile('1990-05-15', ['наука']);
    first.createHabit('Зарядка', 'daily');
    first.markDone('h1', TODAY);
    for (let i = 0; i < 3; i += 1) first.rollTarot(TODAY);
    const reloaded = boot(kv);
    expect(reloaded.getView().state).toEqual(first.getView().state);

    const raw = JSON.parse(kv.data.get('personal-calendar:state')!);
    raw.state.spreads.push({ date: '2026-02-30', rolls: [1] }, { date: '2026-12-01', rolls: [99] });
    kv.data.set('personal-calendar:state', JSON.stringify(raw));
    const damaged = boot(kv).getView().state;
    expect(damaged.spreads).toEqual([{ date: TODAY, rolls: [5, 17, 30] }]);
    expect(damaged.profile?.birthDate).toBe('1990-05-15');
    expect(damaged.habits).toHaveLength(1);
    expect(damaged.marks).toHaveLength(1);
  });
});
