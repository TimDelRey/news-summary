import { describe, expect, it } from 'vitest';
import { INTEREST_TOPICS, ageInFullYears, validateBirthDate, validateInterests, zodiacSign } from './profile';

const TODAY = '2026-12-13';

describe('validateBirthDate (E1-FR1 AC-1..3)', () => {
  it('AC-1: accepts an existing past date', () => {
    expect(validateBirthDate('1990-05-15', TODAY)).toEqual({ ok: true, value: '1990-05-15' });
  });
  it('accepts today', () => {
    expect(validateBirthDate(TODAY, TODAY).ok).toBe(true);
  });
  it('AC-2: rejects tomorrow with FUTURE_DATE', () => {
    expect(validateBirthDate('2026-12-14', TODAY)).toEqual({ ok: false, error: 'FUTURE_DATE' });
  });
  it('AC-3: rejects 30 February with NONEXISTENT_DATE', () => {
    expect(validateBirthDate('2000-02-30', TODAY)).toEqual({ ok: false, error: 'NONEXISTENT_DATE' });
  });
  it('rejects garbage as NONEXISTENT_DATE', () => {
    expect(validateBirthDate('', TODAY)).toEqual({ ok: false, error: 'NONEXISTENT_DATE' });
  });
  it('does not check an upper age bound', () => {
    expect(validateBirthDate('1800-01-01', TODAY).ok).toBe(true);
  });
});

describe('ageInFullYears (E1-FR1 AC-1, AC-5)', () => {
  it('counts full years', () => {
    expect(ageInFullYears('1990-05-15', '2026-12-13')).toBe(36);
  });
  it('birthday today counts the new year', () => {
    expect(ageInFullYears('1990-12-13', '2026-12-13')).toBe(36);
  });
  it('birthday tomorrow does not yet', () => {
    expect(ageInFullYears('1990-12-14', '2026-12-13')).toBe(35);
  });
  it('born today is 0', () => {
    expect(ageInFullYears('2026-12-13', '2026-12-13')).toBe(0);
  });
  it('29 Feb birthday arrives on 1 March in a non-leap year', () => {
    expect(ageInFullYears('2000-02-29', '2023-02-28')).toBe(22);
    expect(ageInFullYears('2000-02-29', '2023-03-01')).toBe(23);
  });
  it('29 Feb birthday in a leap year', () => {
    expect(ageInFullYears('2000-02-29', '2024-02-29')).toBe(24);
    expect(ageInFullYears('2000-02-29', '2024-02-28')).toBe(23);
  });
});

describe('zodiacSign (E1-FR1 AC-1)', () => {
  const boundaries: Array<[string, string, string, string]> = [
    ['Овен', '03-21', '04-19', 'Рыбы'],
    ['Телец', '04-20', '05-20', 'Овен'],
    ['Близнецы', '05-21', '06-20', 'Телец'],
    ['Рак', '06-21', '07-22', 'Близнецы'],
    ['Лев', '07-23', '08-22', 'Рак'],
    ['Дева', '08-23', '09-22', 'Лев'],
    ['Весы', '09-23', '10-22', 'Дева'],
    ['Скорпион', '10-23', '11-21', 'Весы'],
    ['Стрелец', '11-22', '12-21', 'Скорпион'],
    ['Козерог', '12-22', '01-19', 'Стрелец'],
    ['Водолей', '01-20', '02-18', 'Козерог'],
    ['Рыбы', '02-19', '03-20', 'Водолей'],
  ];
  const nextOf = (sign: string) => boundaries[(boundaries.findIndex((b) => b[0] === sign) + 1) % 12]![0];

  for (const [sign, from, to] of boundaries) {
    it(`${sign}: first day ${from}, last day ${to}`, () => {
      expect(zodiacSign(`1991-${from}`)).toBe(sign);
      expect(zodiacSign(`1991-${to}`)).toBe(sign);
    });
    it(`${sign}: day after ${to} is ${nextOf(sign)}`, () => {
      const [m, d] = to.split('-').map(Number) as [number, number];
      const dt = new Date(Date.UTC(1991, m - 1, d + 1));
      const next = `${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
      expect(zodiacSign(`1991-${next}`)).toBe(nextOf(sign));
    });
  }
  it('29 February is Pisces', () => {
    expect(zodiacSign('2000-02-29')).toBe('Рыбы');
  });
});

describe('interests (E1-FR1 AC-4)', () => {
  it('topics list is data and non-empty', () => {
    expect(INTEREST_TOPICS.length).toBeGreaterThan(0);
  });
  it('accepts a subset of topics', () => {
    const picked = [INTEREST_TOPICS[0]!, INTEREST_TOPICS[2]!];
    expect(validateInterests(picked)).toEqual(picked);
  });
  it('drops unknown topics and duplicates, keeping list order', () => {
    const a = INTEREST_TOPICS[0]!;
    const b = INTEREST_TOPICS[1]!;
    expect(validateInterests([b, 'нет такой', a, b])).toEqual([a, b]);
  });
});
