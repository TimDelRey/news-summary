import { addDays, compare, daysInMonth, formatDate, weekday, type LocalDate } from './dates';
import { isDone, isScheduled, type Habit, type Mark } from './habits';

export type DayState = 'none' | 'partial' | 'all';

export interface CalendarCell {
  date: LocalDate;
  state: DayState;
}

export function habitsForDay(habits: readonly Habit[], day: LocalDate): Habit[] {
  return habits.filter((h) => isScheduled(h, day));
}

export function dayState(habits: readonly Habit[], marks: readonly Mark[], day: LocalDate): DayState {
  const scheduled = habitsForDay(habits, day);
  if (scheduled.length === 0) return 'none';
  return scheduled.every((h) => isDone(marks, h.id, day)) ? 'all' : 'partial';
}

export function monthGrid(
  year: number,
  month: number,
  habits: readonly Habit[],
  marks: readonly Mark[],
): Array<Array<CalendarCell | null>> {
  const cells: Array<CalendarCell | null> = [];
  const lead = weekday(formatDate({ year, month, day: 1 })) - 1;
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth(year, month); day++) {
    const date = formatDate({ year, month, day });
    cells.push({ date, state: dayState(habits, marks, date) });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: Array<Array<CalendarCell | null>> = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function currentStreak(habit: Habit, marks: readonly Mark[], today: LocalDate): number {
  let streak = 0;
  for (let d = today; compare(d, habit.createdOn) >= 0; d = addDays(d, -1)) {
    if (!isScheduled(habit, d)) continue;
    if (isDone(marks, habit.id, d)) streak += 1;
    else if (d !== today) break;
  }
  return streak;
}
