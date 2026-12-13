import { describe, expect, it } from 'vitest';
import type { Habit, Mark } from './habits';
import { currentStreak, dayState, habitsForDay, monthGrid } from './history';

const daily: Habit = { id: 'h1', title: 'A', schedule: 'daily', createdOn: '2026-12-01' };
const mwf: Habit = { id: 'h2', title: 'B', schedule: [1, 3, 5], createdOn: '2026-12-01' };
const marks = (id: string, ...dates: string[]): Mark[] => dates.map((date) => ({ habitId: id, date }));

describe('habitsForDay (E1-FR3 AC-2, AC-5)', () => {
  it('lists only habits scheduled for that day', () => {
    expect(habitsForDay([daily, mwf], '2026-12-08').map((h) => h.id)).toEqual(['h1']);
    expect(habitsForDay([daily, mwf], '2026-12-07').map((h) => h.id)).toEqual(['h1', 'h2']);
  });
});

describe('dayState (E1-FR4 AC-1)', () => {
  it('none when no habit is scheduled', () => {
    expect(dayState([], [], '2026-12-07')).toBe('none');
    expect(dayState([mwf], [], '2026-12-08')).toBe('none');
  });
  it('partial when some scheduled habits are done', () => {
    expect(dayState([daily, mwf], marks('h1', '2026-12-07'), '2026-12-07')).toBe('partial');
  });
  it('partial when none of the scheduled habits is done', () => {
    expect(dayState([daily], [], '2026-12-07')).toBe('partial');
  });
  it('all when every scheduled habit is done', () => {
    const m = [...marks('h1', '2026-12-07'), ...marks('h2', '2026-12-07')];
    expect(dayState([daily, mwf], m, '2026-12-07')).toBe('all');
  });
  it('marks of other days do not count', () => {
    expect(dayState([daily], marks('h1', '2026-12-06'), '2026-12-07')).toBe('partial');
  });
  it('future days use the same rule', () => {
    expect(dayState([daily], [], '2027-01-01')).toBe('partial');
  });
});

describe('monthGrid (E1-FR4 AC-1, AC-2)', () => {
  it('december 2026 starts on Tuesday and has 31 days', () => {
    const grid = monthGrid(2026, 12, [daily], marks('h1', '2026-12-02'));
    expect(grid[0]!.length).toBe(7);
    expect(grid[0]![0]).toBeNull();
    expect(grid[0]![1]).toEqual({ date: '2026-12-01', state: 'partial' });
    expect(grid[0]![2]).toEqual({ date: '2026-12-02', state: 'all' });
    const cells = grid.flat().filter((c) => c !== null);
    expect(cells.length).toBe(31);
    expect(cells[30]!.date).toBe('2026-12-31');
    expect(grid.every((w) => w.length === 7)).toBe(true);
  });
  it('another month shows its own days', () => {
    const grid = monthGrid(2024, 2, [], []);
    const cells = grid.flat().filter((c) => c !== null);
    expect(cells.length).toBe(29);
    expect(cells.every((c) => c!.state === 'none')).toBe(true);
    expect(grid[0]![3]).toEqual({ date: '2024-02-01', state: 'none' });
  });
  it('a month starting on Monday has no leading blanks', () => {
    const grid = monthGrid(2026, 6, [], []);
    expect(grid[0]![0]!.date).toBe('2026-06-01');
  });
});

describe('currentStreak (E1-FR4 AC-4, AC-5)', () => {
  const today = '2026-12-13';
  it('AC-5: no marks gives 0', () => {
    expect(currentStreak(daily, [], today)).toBe(0);
  });
  it('created today and not marked gives 0', () => {
    expect(currentStreak({ ...daily, createdOn: today }, [], today)).toBe(0);
  });
  it('counts consecutive done days including today', () => {
    expect(currentStreak(daily, marks('h1', '2026-12-11', '2026-12-12', '2026-12-13'), today)).toBe(3);
  });
  it('today not marked does not reset the streak', () => {
    expect(currentStreak(daily, marks('h1', '2026-12-11', '2026-12-12'), today)).toBe(2);
  });
  it('a missed yesterday breaks the streak', () => {
    expect(currentStreak(daily, marks('h1', '2026-12-10', '2026-12-13'), today)).toBe(1);
    expect(currentStreak(daily, marks('h1', '2026-12-10', '2026-12-11'), today)).toBe(0);
  });
  it('stops at createdOn', () => {
    const h = { ...daily, createdOn: '2026-12-12' };
    expect(currentStreak(h, marks('h1', '2026-12-11', '2026-12-12', '2026-12-13'), today)).toBe(2);
  });
  it('weekday habit skips unscheduled days', () => {
    const m = marks('h2', '2026-12-07', '2026-12-09', '2026-12-11');
    expect(currentStreak(mwf, m, today)).toBe(3);
  });
  it('weekday habit: a missed scheduled day breaks it', () => {
    const m = marks('h2', '2026-12-07', '2026-12-11');
    expect(currentStreak(mwf, m, today)).toBe(1);
  });
  it('ignores marks of other habits', () => {
    expect(currentStreak(daily, marks('h2', '2026-12-13'), today)).toBe(0);
  });
});
