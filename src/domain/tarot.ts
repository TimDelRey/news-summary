import { TAROT_CARDS, type TarotCard } from '../content/tarotCards';
import { compare, isValidDate, type LocalDate } from './dates';
import { fail, ok, type Result } from './errors';
import type { Random } from './random';

export const DECK_SIZE = 78;
export const BASE_CARDS = 3;
export const MAX_CARDS = 4;

export interface Spread {
  date: LocalDate;
  rolls: number[];
}

export function rollPercentile(random: Random): number {
  const tens = random.d10();
  const units = random.d10();
  const value = tens * 10 + units;
  return value === 0 ? 100 : value;
}

export function drawRoll(random: Random, taken: readonly number[]): number {
  for (;;) {
    const value = rollPercentile(random);
    if (value <= DECK_SIZE && !taken.includes(value)) return value;
  }
}

export function canRoll(spread: Spread | undefined, day: LocalDate, today: LocalDate): Result<void> {
  const order = compare(day, today);
  if (order > 0) return fail('TAROT_FUTURE_DAY');
  if (order < 0) return fail('TAROT_PAST_DAY');
  if (spread && spread.rolls.length >= MAX_CARDS) return fail('TAROT_SPREAD_COMPLETE');
  return ok(undefined);
}

export function findSpread(spreads: readonly Spread[] | undefined, day: LocalDate): Spread | undefined {
  return spreads?.find((s) => s.date === day);
}

export function withRoll(spreads: readonly Spread[] | undefined, day: LocalDate, roll: number): Spread[] {
  const list = spreads ?? [];
  if (!list.some((s) => s.date === day)) return [...list, { date: day, rolls: [roll] }];
  return list.map((s) => (s.date === day ? { ...s, rolls: [...s.rolls, roll] } : s));
}

function isValidSpread(value: unknown): value is Spread {
  if (typeof value !== 'object' || value === null) return false;
  const { date, rolls } = value as { date?: unknown; rolls?: unknown };
  if (typeof date !== 'string' || !isValidDate(date)) return false;
  if (!Array.isArray(rolls) || rolls.length < 1 || rolls.length > MAX_CARDS) return false;
  const numbers = rolls.every((r) => Number.isInteger(r) && r >= 1 && r <= DECK_SIZE);
  return numbers && new Set(rolls).size === rolls.length;
}

export function normalizeSpreads(raw: unknown): Spread[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: Spread[] = [];
  for (const item of raw) {
    if (!isValidSpread(item) || seen.has(item.date)) continue;
    seen.add(item.date);
    result.push({ date: item.date, rolls: [...item.rolls] });
  }
  return result;
}

export interface DrawnCard {
  roll: number;
  name: string;
  meaning: string;
  clarifying: boolean;
}

export type TarotTileState =
  | { kind: 'future' }
  | { kind: 'past-empty' }
  | { kind: 'past-spread'; cards: DrawnCard[] }
  | { kind: 'today-empty' }
  | { kind: 'today-drawing'; cards: DrawnCard[] }
  | { kind: 'today-ready'; cards: DrawnCard[] }
  | { kind: 'today-complete'; cards: DrawnCard[] };

export function cardForRoll(roll: number): TarotCard {
  const card = TAROT_CARDS[roll - 1];
  if (!card) throw new Error(`No card for roll ${roll}`);
  return card;
}

export function drawnCards(spread: Spread): DrawnCard[] {
  return spread.rolls.map((roll, i) => ({ roll, ...cardForRoll(roll), clarifying: i >= BASE_CARDS }));
}

export function tarotTileState(spread: Spread | undefined, day: LocalDate, today: LocalDate): TarotTileState {
  const order = compare(day, today);
  if (order > 0) return { kind: 'future' };
  const cards = spread ? drawnCards(spread) : [];
  if (order < 0) return cards.length ? { kind: 'past-spread', cards } : { kind: 'past-empty' };
  if (cards.length === 0) return { kind: 'today-empty' };
  if (cards.length < BASE_CARDS) return { kind: 'today-drawing', cards };
  return cards.length === BASE_CARDS ? { kind: 'today-ready', cards } : { kind: 'today-complete', cards };
}
