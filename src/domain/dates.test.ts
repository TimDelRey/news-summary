import { describe, expect, it } from 'vitest';
import {
  addDays,
  compare,
  daysInMonth,
  formatDate,
  isLeapYear,
  isValidDate,
  parseDate,
  weekday,
} from './dates';

describe('isValidDate', () => {
  it('accepts existing dates', () => {
    expect(isValidDate('2024-02-29')).toBe(true);
    expect(isValidDate('2000-12-31')).toBe(true);
  });
  it('rejects nonexistent dates', () => {
    expect(isValidDate('2023-02-29')).toBe(false);
    expect(isValidDate('2024-02-30')).toBe(false);
    expect(isValidDate('2024-04-31')).toBe(false);
    expect(isValidDate('2024-13-01')).toBe(false);
    expect(isValidDate('2024-00-10')).toBe(false);
    expect(isValidDate('2024-01-00')).toBe(false);
  });
  it('rejects malformed strings', () => {
    expect(isValidDate('')).toBe(false);
    expect(isValidDate('2024-1-1')).toBe(false);
    expect(isValidDate('abc')).toBe(false);
    expect(isValidDate('2024-01-01T00:00')).toBe(false);
  });
});

describe('parseDate / formatDate', () => {
  it('round-trips', () => {
    expect(parseDate('2024-03-09')).toEqual({ year: 2024, month: 3, day: 9 });
    expect(formatDate({ year: 2024, month: 3, day: 9 })).toBe('2024-03-09');
  });
});

describe('compare', () => {
  it('orders dates lexicographically', () => {
    expect(compare('2024-01-01', '2024-01-02')).toBeLessThan(0);
    expect(compare('2024-02-01', '2024-01-31')).toBeGreaterThan(0);
    expect(compare('2024-05-05', '2024-05-05')).toBe(0);
  });
});

describe('leap year and month length', () => {
  it('detects leap years', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(2023)).toBe(false);
  });
  it('gives month lengths', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2023, 2)).toBe(28);
    expect(daysInMonth(2024, 4)).toBe(30);
    expect(daysInMonth(2024, 12)).toBe(31);
  });
});

describe('weekday (Mon=1..Sun=7)', () => {
  it('computes known dates', () => {
    expect(weekday('2026-12-13')).toBe(7);
    expect(weekday('2026-12-14')).toBe(1);
    expect(weekday('2024-02-29')).toBe(4);
    expect(weekday('2000-01-01')).toBe(6);
  });
});

describe('addDays', () => {
  it('crosses month and year boundaries', () => {
    expect(addDays('2024-01-31', 1)).toBe('2024-02-01');
    expect(addDays('2024-12-31', 1)).toBe('2025-01-01');
    expect(addDays('2025-01-01', -1)).toBe('2024-12-31');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
    expect(addDays('2023-03-01', -1)).toBe('2023-02-28');
    expect(addDays('2024-01-01', 366)).toBe('2025-01-01');
    expect(addDays('2024-05-10', 0)).toBe('2024-05-10');
  });
});
