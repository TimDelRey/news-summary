import type { LocalDate } from './dates';

export const INTEREST_BONUS = 3;
export const HIDE_STEP = 1;
export const MAX_HIDDEN = 500;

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
  topic: string;
  score: number;
  hidden: boolean;
  reasons: string[];
  recommendationReason?: string;
}

export interface RankOptions {
  interests: readonly string[];
  hiddenIds: readonly string[];
  onlyMine: boolean;
  hiddenTopics?: Readonly<Record<string, readonly string[]>>;
}

export type NewsTileState =
  | { kind: 'loading' }
  | { kind: 'empty'; reason: 'no-news' | 'no-matching' }
  | { kind: 'ready'; entries: RankedNews[] };

export function primaryTopic(item: NewsItem): string {
  return item.tags[0] ?? '';
}

export function topicHidden(
  items: readonly NewsItem[],
  hiddenIds: readonly string[],
  hiddenTopics?: Readonly<Record<string, readonly string[]>>,
): Record<string, number> {
  const topicById = new Map(items.map(({ id, tags }) => [id, tags]));
  const counts: Record<string, number> = {};
  for (const id of hiddenIds) {
    for (const tag of hiddenTopics?.[id] ?? topicById.get(id) ?? []) counts[tag] = (counts[tag] ?? 0) + 1;
  }
  return counts;
}

function tagWeight(tag: string, interests: readonly string[], counts: Record<string, number>): number {
  return Math.max(0, (interests.includes(tag) ? INTEREST_BONUS : 0) - (counts[tag] ?? 0) * HIDE_STEP);
}

export function cardTopic(item: NewsItem, interests: readonly string[], counts: Record<string, number>): string {
  let best = item.tags[0] ?? '';
  let bestWeight = -1;
  for (const tag of item.tags) {
    const weight = tagWeight(tag, interests, counts);
    if (weight > bestWeight) {
      best = tag;
      bestWeight = weight;
    }
  }
  return best;
}

function explain(item: NewsItem, topic: string, interests: readonly string[], counts: Record<string, number>): string[] {
  const reasons: string[] = [];
  if (interests.length === 0) {
    reasons.push('Интересы не выбраны: порядок по умолчанию, новые выше.');
  } else if (!topic) {
    reasons.push('Источник не указал знакомую рубрику. На порядок влияет дата публикации.');
  } else if (interests.includes(topic)) {
    reasons.push(`Тема «${topic}» есть в ваших интересах.`);
  } else {
    const other = item.tags.some((t) => t !== topic && interests.includes(t));
    reasons.push(`Тема «${topic}» не входит в ваши интересы.${other ? ' Другая тема новости есть в ваших интересах.' : ''}`);
  }
  if ((counts[topic] ?? 0) > 0) {
    reasons.push(`Тема «${topic}» понижена: скрыто новостей по теме — ${counts[topic]}.`);
  }
  return reasons;
}

export function rankNews(items: readonly NewsItem[], options: RankOptions): RankedNews[] {
  const counts = topicHidden(items, options.hiddenIds, options.hiddenTopics);
  const hidden = new Set(options.hiddenIds);
  const entries = items
    .filter((item) => !options.onlyMine || item.tags.some((t) => options.interests.includes(t)))
    .map((item) => {
      const topic = cardTopic(item, options.interests, counts);
      return {
        item,
        topic,
        score: item.tags.reduce((sum, tag) => sum + tagWeight(tag, options.interests, counts), 0),
        hidden: hidden.has(item.id),
        reasons: explain(item, topic, options.interests, counts),
      };
    });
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

export function normalizeHiddenNews(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of raw) {
    if (typeof value !== 'string' || value === '' || value.length > 200 || seen.has(value)) continue;
    seen.add(value);
    result.push(value);
    if (result.length >= MAX_HIDDEN) break;
  }
  return result;
}
