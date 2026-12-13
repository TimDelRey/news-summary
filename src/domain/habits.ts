import { compare, weekday, type LocalDate } from './dates';
import { fail, ok, type Result } from './errors';

export type Schedule = 'daily' | number[];

export interface Habit {
  id: string;
  title: string;
  schedule: Schedule;
  createdOn: LocalDate;
}

export interface Mark {
  habitId: string;
  date: LocalDate;
}

export function validateTitle(title: string): Result<string> {
  const trimmed = title.trim();
  return trimmed === '' ? fail('EMPTY_TITLE') : ok(trimmed);
}

export function isScheduled(habit: Habit, day: LocalDate): boolean {
  if (compare(day, habit.createdOn) < 0) return false;
  return habit.schedule === 'daily' || habit.schedule.includes(weekday(day));
}

export function canMark(habit: Habit, day: LocalDate, today: LocalDate): Result {
  if (compare(day, today) > 0) return fail('FUTURE_DAY');
  if (!isScheduled(habit, day)) return fail('NOT_SCHEDULED');
  return ok(undefined);
}

export function isDone(marks: readonly Mark[], habitId: string, day: LocalDate): boolean {
  return marks.some((m) => m.habitId === habitId && m.date === day);
}

