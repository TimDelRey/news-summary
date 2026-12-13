import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { fnv1a, pickText } from './horoscope';

const pool = Array.from({ length: 7 }, (_, i) => `text-${i}`);

describe('pickText', () => {
  it('is deterministic for the same sign and day', () => {
    expect(pickText(pool, 'Телец', '2026-12-13')).toBe(pickText(pool, 'Телец', '2026-12-13'));
  });
  it('changes on consecutive days and cycles with the pool length', () => {
    const day = '2026-12-13';
    expect(pickText(pool, 'Овен', day)).not.toBe(pickText(pool, 'Овен', addDays(day, 1)));
    expect(pickText(pool, 'Овен', day)).toBe(pickText(pool, 'Овен', addDays(day, 7)));
  });
  it('works for days before 1970', () => {
    expect(pool).toContain(pickText(pool, 'Рак', '1960-03-01'));
  });
  it('rejects an empty pool', () => {
    expect(() => pickText([], 'Рак', '2026-12-13')).toThrow();
  });
  it('fnv1a is a stable 32-bit hash', () => {
    expect(fnv1a('')).toBe(0x811c9dc5);
    expect(fnv1a('a')).toBe(0xe40c292c);
  });
});
