import { describe, expect, it } from 'vitest';
import { SequenceRandom } from '../state/random';
import {
  canRoll,
  drawRoll,
  findSpread,
  normalizeSpreads,
  rollPercentile,
  withRoll,
  type Spread,
} from './tarot';

describe('rollPercentile', () => {
  it('combines two d10 into 1..99 and maps 00 to 100', () => {
    expect(rollPercentile(new SequenceRandom([1, 7]))).toBe(17);
    expect(rollPercentile(new SequenceRandom([0, 5]))).toBe(5);
    expect(rollPercentile(new SequenceRandom([0, 0]))).toBe(100);
    expect(rollPercentile(new SequenceRandom([9, 9]))).toBe(99);
  });
});

describe('drawRoll', () => {
  it('rerolls values above 78 and duplicates', () => {
    const random = new SequenceRandom([0, 0, 8, 0, 3, 3, 1, 2, 3, 3]);
    expect(drawRoll(random, [33])).toBe(12);
  });
  it('accepts the bounds 1 and 78', () => {
    expect(drawRoll(new SequenceRandom([0, 1]), [])).toBe(1);
    expect(drawRoll(new SequenceRandom([7, 8]), [])).toBe(78);
  });
});

describe('canRoll', () => {
  const full: Spread = { date: '2026-12-13', rolls: [1, 2, 3, 4] };
  it('rejects future and past days', () => {
    expect(canRoll(undefined, '2026-12-14', '2026-12-13')).toEqual({ ok: false, error: 'TAROT_FUTURE_DAY' });
    expect(canRoll(undefined, '2026-12-12', '2026-12-13')).toEqual({ ok: false, error: 'TAROT_PAST_DAY' });
  });
  it('allows today until four cards are drawn', () => {
    expect(canRoll(undefined, '2026-12-13', '2026-12-13').ok).toBe(true);
    expect(canRoll({ date: '2026-12-13', rolls: [1, 2, 3] }, '2026-12-13', '2026-12-13').ok).toBe(true);
    expect(canRoll(full, '2026-12-13', '2026-12-13')).toEqual({ ok: false, error: 'TAROT_SPREAD_COMPLETE' });
  });
});

describe('spreads by day', () => {
  it('adds rolls to the spread of the same day only', () => {
    const a = withRoll(undefined, '2026-12-13', 5);
    const b = withRoll(a, '2026-12-13', 9);
    const c = withRoll(b, '2026-12-12', 7);
    expect(findSpread(c, '2026-12-13')?.rolls).toEqual([5, 9]);
    expect(findSpread(c, '2026-12-12')?.rolls).toEqual([7]);
    expect(findSpread(c, '2026-12-11')).toBeUndefined();
  });
});

describe('normalizeSpreads', () => {
  it('keeps valid entries and drops broken ones one by one', () => {
    const raw = [
      { date: '2026-12-13', rolls: [1, 2, 3] },
      { date: '2026-02-30', rolls: [1] },
      { date: '2026-12-12', rolls: [1, 1] },
      { date: '2026-12-11', rolls: [79] },
      { date: '2026-12-10', rolls: [1, 2, 3, 4, 5] },
      { date: '2026-12-09', rolls: [] },
      { date: '2026-12-13', rolls: [9] },
      'x',
      null,
    ];
    expect(normalizeSpreads(raw)).toEqual([{ date: '2026-12-13', rolls: [1, 2, 3] }]);
  });
  it('returns an empty list for non-arrays', () => {
    expect(normalizeSpreads(undefined)).toEqual([]);
    expect(normalizeSpreads({})).toEqual([]);
  });
});
