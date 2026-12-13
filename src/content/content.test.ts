import { describe, expect, it } from 'vitest';
import { ZODIAC_TABLE } from '../domain/profile';
import { HOROSCOPES, INSTALLS } from './horoscopes';
import { TAROT_CARDS } from './tarotCards';

describe('tarot deck (E1-FR6 AC-5)', () => {
  it('has 78 cards with unique names and non-empty meanings', () => {
    expect(TAROT_CARDS).toHaveLength(78);
    expect(new Set(TAROT_CARDS.map((c) => c.name)).size).toBe(78);
    expect(TAROT_CARDS.every((c) => c.meaning.trim().length > 20)).toBe(true);
  });
  it('has unique meanings', () => {
    expect(new Set(TAROT_CARDS.map((c) => c.meaning)).size).toBe(78);
  });
  it('follows the deck order: 22 major, then Wands, Cups, Swords, Pentacles', () => {
    expect(TAROT_CARDS[0]!.name).toBe('Шут (0)');
    expect(TAROT_CARDS[21]!.name).toBe('Мир (XXI)');
    expect(TAROT_CARDS[22]!.name).toBe('Туз Жезлов');
    expect(TAROT_CARDS[35]!.name).toBe('Король Жезлов');
    expect(TAROT_CARDS[36]!.name).toBe('Туз Кубков');
    expect(TAROT_CARDS[50]!.name).toBe('Туз Мечей');
    expect(TAROT_CARDS[64]!.name).toBe('Туз Пентаклей');
    expect(TAROT_CARDS[77]!.name).toBe('Король Пентаклей');
  });
});

describe('horoscopes and installs (E1-FR5 AC-1)', () => {
  it('keys equal the zodiac signs of ZODIAC_TABLE', () => {
    expect(Object.keys(HOROSCOPES).sort()).toEqual(ZODIAC_TABLE.map((z) => z.sign).sort());
  });
  it('has at least 7 distinct horoscopes per sign', () => {
    for (const [sign, pool] of Object.entries(HOROSCOPES)) {
      expect(pool.length, sign).toBeGreaterThanOrEqual(7);
      expect(new Set(pool).size, sign).toBe(pool.length);
      expect(pool.every((t) => t.trim().length > 20)).toBe(true);
    }
  });
  it('has no horoscope text shared between signs', () => {
    const all = Object.values(HOROSCOPES).flat();
    expect(new Set(all).size).toBe(all.length);
  });
  it('has at least 21 distinct installs', () => {
    expect(INSTALLS.length).toBeGreaterThanOrEqual(21);
    expect(new Set(INSTALLS).size).toBe(INSTALLS.length);
    expect(INSTALLS.every((t) => t.trim().length > 10)).toBe(true);
  });
});
