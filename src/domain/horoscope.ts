import { HOROSCOPES, INSTALLS } from '../content/horoscopes';
import { epochDay, type LocalDate } from './dates';
import { zodiacSign } from './profile';

export function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function pickText(pool: readonly string[], sign: string, day: LocalDate): string {
  if (pool.length === 0) throw new Error('Empty text pool');
  const index = (((fnv1a(sign) + epochDay(day)) % pool.length) + pool.length) % pool.length;
  return pool[index] as string;
}

export type HoroscopeState =
  | { kind: 'no-profile' }
  | { kind: 'ready'; sign: string; horoscope: string; install: string };

export function horoscopeState(
  birthDate: LocalDate | undefined,
  day: LocalDate,
  horoscopes: Readonly<Record<string, readonly string[]>> = HOROSCOPES,
  installs: readonly string[] = INSTALLS,
): HoroscopeState {
  if (!birthDate) return { kind: 'no-profile' };
  const sign = zodiacSign(birthDate);
  const pool = horoscopes[sign];
  if (!pool) throw new Error(`No horoscopes for ${sign}`);
  return { kind: 'ready', sign, horoscope: pickText(pool, sign, day), install: pickText(installs, sign, day) };
}
