import { compare, isValidDate, parseDate, type LocalDate } from './dates';
import { fail, ok, type Result } from './errors';

export const INTEREST_TOPICS: readonly string[] = [
  'политика',
  'экономика',
  'технологии',
  'наука',
  'спорт',
  'культура',
  'здоровье',
  'происшествия',
];

export interface ZodiacRange {
  sign: string;
  from: string;
  to: string;
}

export const ZODIAC_TABLE: readonly ZodiacRange[] = [
  { sign: 'Овен', from: '03-21', to: '04-19' },
  { sign: 'Телец', from: '04-20', to: '05-20' },
  { sign: 'Близнецы', from: '05-21', to: '06-20' },
  { sign: 'Рак', from: '06-21', to: '07-22' },
  { sign: 'Лев', from: '07-23', to: '08-22' },
  { sign: 'Дева', from: '08-23', to: '09-22' },
  { sign: 'Весы', from: '09-23', to: '10-22' },
  { sign: 'Скорпион', from: '10-23', to: '11-21' },
  { sign: 'Стрелец', from: '11-22', to: '12-21' },
  { sign: 'Козерог', from: '12-22', to: '01-19' },
  { sign: 'Водолей', from: '01-20', to: '02-18' },
  { sign: 'Рыбы', from: '02-19', to: '03-20' },
];

export function validateBirthDate(value: string, today: LocalDate): Result<LocalDate> {
  if (!isValidDate(value)) return fail('NONEXISTENT_DATE');
  if (compare(value, today) > 0) return fail('FUTURE_DATE');
  return ok(value);
}

export function ageInFullYears(birth: LocalDate, today: LocalDate): number {
  const b = parseDate(birth);
  const t = parseDate(today);
  const beforeBirthday = t.month < b.month || (t.month === b.month && t.day < b.day);
  return t.year - b.year - (beforeBirthday ? 1 : 0);
}

export function zodiacSign(birth: LocalDate): string {
  const md = birth.slice(5);
  const hit = ZODIAC_TABLE.find((r) => (r.from <= r.to ? md >= r.from && md <= r.to : md >= r.from || md <= r.to));
  if (!hit) throw new Error(`No zodiac sign for ${birth}`);
  return hit.sign;
}

export function validateInterests(selected: readonly string[]): string[] {
  const set = new Set(selected);
  return INTEREST_TOPICS.filter((t) => set.has(t));
}
