import type { LocalDate } from './dates';

export const INTEREST_BONUS = 3;
export const LIKE_STEP = 1;
export const MAX_LIKED = 500;

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  publishedAt: LocalDate;
  url: string;
  imageUrl?: string;
  tags: readonly string[];
}

export interface RankedNews {
  item: NewsItem;
  score: number;
  reasons: string[];
}

export interface RankOptions {
  interests: readonly string[];
  likedIds: readonly string[];
  onlyMine: boolean;
}

export type NewsTileState =
  | { kind: 'loading' }
  | { kind: 'empty'; reason: 'no-news' | 'no-matching' }
  | { kind: 'ready'; entries: RankedNews[] };

export function primaryTopic(item: NewsItem): string {
  return item.tags[0] ?? '';
}

export function topicLikes(items: readonly NewsItem[], likedIds: readonly string[]): Record<string, number> {
  const liked = new Set(likedIds);
  const likes: Record<string, number> = {};
  for (const item of items) {
    if (!liked.has(item.id)) continue;
    for (const tag of item.tags) likes[tag] = (likes[tag] ?? 0) + LIKE_STEP;
  }
  return likes;
}

function explain(item: NewsItem, interests: readonly string[], likes: Record<string, number>): string[] {
  const reasons: string[] = [];
  if (interests.length === 0) {
    reasons.push('Интересы не выбраны: порядок по умолчанию, новые выше.');
  } else {
    const matched = item.tags.filter((t) => interests.includes(t));
    reasons.push(
      matched.length
        ? `Тема «${matched.join('», «')}» есть в ваших интересах.`
        : 'Темы новости не входят в ваши интересы.',
    );
  }
  const liked = item.tags.filter((t) => (likes[t] ?? 0) > 0);
  if (liked.length) {
    reasons.push(`Повлияли отметки «интересно» по теме: ${liked.map((t) => `${t} (${likes[t]})`).join(', ')}.`);
  }
  return reasons;
}

export function rankNews(items: readonly NewsItem[], options: RankOptions): RankedNews[] {
  const likes = topicLikes(items, options.likedIds);
  const entries = items
    .filter((item) => !options.onlyMine || item.tags.some((t) => options.interests.includes(t)))
    .map((item) => ({
      item,
      score: item.tags.reduce(
        (sum, tag) => sum + (options.interests.includes(tag) ? INTEREST_BONUS : 0) + (likes[tag] ?? 0),
        0,
      ),
      reasons: explain(item, options.interests, likes),
    }));
  return entries.sort(
    (a, b) =>
      b.score - a.score ||
      (a.item.publishedAt < b.item.publishedAt ? 1 : a.item.publishedAt > b.item.publishedAt ? -1 : 0) ||
      (a.item.id < b.item.id ? -1 : 1),
  );
}

export function newsTileState(items: readonly NewsItem[] | null, options: RankOptions): NewsTileState {
  if (items === null) return { kind: 'loading' };
  if (items.length === 0) return { kind: 'empty', reason: 'no-news' };
  const entries = rankNews(items, options);
  return entries.length ? { kind: 'ready', entries } : { kind: 'empty', reason: 'no-matching' };
}

export function normalizeLikedNews(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of raw) {
    if (typeof value !== 'string' || value === '' || value.length > 200 || seen.has(value)) continue;
    seen.add(value);
    result.push(value);
    if (result.length >= MAX_LIKED) break;
  }
  return result;
}
