import { describe, expect, it } from 'vitest';
import { canMark, isScheduled, validateTitle, type Habit } from './habits';

const daily: Habit = { id: 'h1', title: 'Зарядка', schedule: 'daily', createdOn: '2026-12-10' };
const monWed: Habit = { id: 'h2', title: 'Бег', schedule: [1, 3], createdOn: '2026-12-01' };

describe('validateTitle (E1-FR2 AC-3)', () => {
  it('trims and accepts a title', () => {
    expect(validateTitle('  Чтение ')).toEqual({ ok: true, value: 'Чтение' });
  });
  it('rejects empty and whitespace-only titles with EMPTY_TITLE', () => {
    expect(validateTitle('')).toEqual({ ok: false, error: 'EMPTY_TITLE' });
    expect(validateTitle('   ')).toEqual({ ok: false, error: 'EMPTY_TITLE' });
  });
});

describe('isScheduled', () => {
  it('E1-FR2 AC-1: daily habit is scheduled every day from createdOn', () => {
    expect(isScheduled(daily, '2026-12-10')).toBe(true);
    expect(isScheduled(daily, '2026-12-13')).toBe(true);
    expect(isScheduled(daily, '2027-03-01')).toBe(true);
  });
  it('E1-FR2 AC-4: not scheduled before createdOn', () => {
    expect(isScheduled(daily, '2026-12-09')).toBe(false);
  });
  it('E1-FR2 AC-2: weekday habit only on chosen weekdays (Mon=1)', () => {
    expect(isScheduled(monWed, '2026-12-07')).toBe(true);
    expect(isScheduled(monWed, '2026-12-09')).toBe(true);
    expect(isScheduled(monWed, '2026-12-08')).toBe(false);
    expect(isScheduled(monWed, '2026-12-13')).toBe(false);
  });
});

describe('canMark (E1-FR3, E1-BR1)', () => {
  const today = '2026-12-13';
  it('AC-1: today is allowed', () => {
    expect(canMark(daily, today, today)).toEqual({ ok: true, value: undefined });
  });
  it('AC-3: a past scheduled day is allowed', () => {
    expect(canMark(daily, '2026-12-11', today).ok).toBe(true);
  });
  it('AC-4 / E1-BR1: a future day gives FUTURE_DAY', () => {
    expect(canMark(daily, '2026-12-14', today)).toEqual({ ok: false, error: 'FUTURE_DAY' });
  });
  it('FUTURE_DAY takes precedence over NOT_SCHEDULED', () => {
    expect(canMark(monWed, '2026-12-15', today)).toEqual({ ok: false, error: 'FUTURE_DAY' });
  });
  it('AC-5: an unscheduled day gives NOT_SCHEDULED', () => {
    expect(canMark(monWed, '2026-12-12', today)).toEqual({ ok: false, error: 'NOT_SCHEDULED' });
    expect(canMark(daily, '2026-12-09', today)).toEqual({ ok: false, error: 'NOT_SCHEDULED' });
  });
});
