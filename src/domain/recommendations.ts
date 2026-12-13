import { isValidDate } from './dates';
import { MAX_HIDDEN, type RankedNews } from './news';
import { INTEREST_TOPICS, validateInterests } from './profile';

export const MAX_CANDIDATES = 40;
export const MAX_SELECTION = 12;
const MAX_TITLE = 280;
const MAX_REASON = 200;

interface Candidate {
  title: string;
  tags: readonly string[];
  date: string;
}

export interface RecommendationRequest {
  candidates: Candidate[];
  interests: string[];
  hiddenCounts: Record<string, number>;
}

export interface RecommendationPick {
  index: number;
  reason: string;
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function topics(value: unknown): string[] {
  return Array.isArray(value) ? validateInterests(value.filter((tag): tag is string => typeof tag === 'string')) : [];
}

export function parseRecommendationRequest(value: unknown): RecommendationRequest | undefined {
  if (!record(value) || !Array.isArray(value.candidates) || value.candidates.length < 2 || value.candidates.length > MAX_CANDIDATES) return;
  const candidates: Candidate[] = [];
  for (const candidate of value.candidates) {
    if (!record(candidate) || typeof candidate.title !== 'string' || typeof candidate.date !== 'string' || !isValidDate(candidate.date)) return;
    const title = candidate.title.trim().slice(0, MAX_TITLE);
    if (!title) return;
    candidates.push({ title, tags: topics(candidate.tags), date: candidate.date });
  }
  const hiddenCounts: Record<string, number> = {};
  const rawCounts = record(value.hiddenCounts) ? value.hiddenCounts : {};
  for (const topic of INTEREST_TOPICS) {
    const count = rawCounts[topic];
    if (typeof count === 'number' && Number.isInteger(count) && count > 0) hiddenCounts[topic] = Math.min(count, MAX_HIDDEN);
  }
  return { candidates, interests: topics(value.interests), hiddenCounts };
}

export function parseRecommendationPicks(value: unknown, candidateCount: number): RecommendationPick[] | undefined {
  if (!Array.isArray(value) || !value.length || value.length > Math.min(candidateCount, MAX_SELECTION)) return;
  const seen = new Set<number>();
  const picks: RecommendationPick[] = [];
  for (const pick of value) {
    if (!record(pick) || typeof pick.index !== 'number' || !Number.isInteger(pick.index) ||
      pick.index < 0 || pick.index >= candidateCount || seen.has(pick.index) || typeof pick.reason !== 'string') return;
    const reason = pick.reason.trim();
    if (!reason || reason.length > MAX_REASON) return;
    seen.add(pick.index);
    picks.push({ index: pick.index, reason });
  }
  return picks;
}

export function recommendationRequest(
  entries: readonly RankedNews[], interests: readonly string[], hiddenCounts: Record<string, number>,
): RecommendationRequest | undefined {
  return parseRecommendationRequest({
    candidates: entries.slice(0, MAX_CANDIDATES).map(({ item }) => ({
      title: item.title, tags: item.tags, date: item.publishedAt,
    })),
    interests, hiddenCounts,
  });
}

export function applyRecommendations(
  entries: RankedNews[], picks: readonly RecommendationPick[] | undefined,
): RankedNews[] {
  if (!picks) return entries;
  const selected = picks.flatMap(({ index, reason }) => {
    const entry = entries[index];
    return entry && !entry.hidden ? [{ ...entry, recommendationReason: reason }] : [];
  });
  const selectedIds = new Set(selected.map(({ item }) => item.id));
  return [...selected, ...entries.filter(({ item }) => !selectedIds.has(item.id))];
}
