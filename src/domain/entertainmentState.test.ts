import { describe, expect, it } from 'vitest';
import { addDays, epochDay } from './dates';
import { horoscopeLabelVisible, ENTERTAINMENT_LABEL, TAROT_RULE_HINT, tarotLabelVisible } from './entertainment';
import { horoscopeState } from './horoscope';
import { cardForRoll, tarotTileState } from './tarot';

describe('epochDay', () => {
  it('counts days since 1970-01-01', () => {
    expect(epochDay('1970-01-01')).toBe(0);
    expect(epochDay('1970-01-02')).toBe(1);
    expect(epochDay('1969-12-31')).toBe(-1);
    expect(epochDay('2024-03-01') - epochDay('2024-02-28')).toBe(2);
    expect(epochDay(addDays('2026-12-13', 1)) - epochDay('2026-12-13')).toBe(1);
  });
});

describe('horoscopeState', () => {
  it('is no-profile without a birth date', () => {
    expect(horoscopeState(undefined, '2026-12-13')).toEqual({ kind: 'no-profile' });
  });
  it('is ready with the sign, a horoscope and an install', () => {
    const s = horoscopeState('1990-05-15', '2026-12-13');
    expect(s.kind).toBe('ready');
    if (s.kind === 'ready') {
      expect(s.sign).toBe('Телец');
      expect(s.horoscope.length).toBeGreaterThan(0);
      expect(s.install.length).toBeGreaterThan(0);
    }
  });
});

describe('tarotTileState', () => {
  const today = '2026-12-13';
  it('covers every state of the tile', () => {
    expect(tarotTileState(undefined, '2026-12-14', today).kind).toBe('future');
    expect(tarotTileState(undefined, '2026-12-12', today).kind).toBe('past-empty');
    expect(tarotTileState({ date: '2026-12-12', rolls: [3] }, '2026-12-12', today).kind).toBe('past-spread');
    expect(tarotTileState(undefined, today, today).kind).toBe('today-empty');
    expect(tarotTileState({ date: today, rolls: [1] }, today, today).kind).toBe('today-drawing');
    expect(tarotTileState({ date: today, rolls: [1, 2] }, today, today).kind).toBe('today-drawing');
    expect(tarotTileState({ date: today, rolls: [1, 2, 3] }, today, today).kind).toBe('today-ready');
    expect(tarotTileState({ date: today, rolls: [1, 2, 3, 4] }, today, today).kind).toBe('today-complete');
  });
  it('marks only the fourth card as clarifying and maps roll to deck position', () => {
    const s = tarotTileState({ date: today, rolls: [5, 17, 78, 40] }, today, today);
    if (s.kind !== 'today-complete') throw new Error('unexpected');
    expect(s.cards.map((c) => c.clarifying)).toEqual([false, false, false, true]);
    expect(s.cards[2]!.name).toBe(cardForRoll(78).name);
    expect(s.cards[0]!.name).toBe(cardForRoll(5).name);
  });
});

describe('entertainment label', () => {
  it('has the agreed text', () => {
    expect(ENTERTAINMENT_LABEL).toBe('Развлекательный контент');
  });
  it('is visible whenever entertainment content is shown', () => {
    expect(horoscopeLabelVisible('ready')).toBe(true);
    expect(horoscopeLabelVisible('no-profile')).toBe(false);
    expect(tarotLabelVisible()).toBe(true);
  });
});

describe('tarot rule hint', () => {
  it('tells the user a new spread is available once a day', () => {
    expect(TAROT_RULE_HINT).toBe('Новый расклад — раз в день.');
  });
});
