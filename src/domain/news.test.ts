import { describe, expect, it } from 'vitest';
import {
  INTEREST_BONUS,
  newsTileState,
  normalizeLikedNews,
  rankNews,
  topicLikes,
  type NewsItem,
  type RankOptions,
} from './news';

const item = (id: string, publishedAt: string, ...tags: string[]): NewsItem => ({
  id,
  title: `title ${id}`,
  source: 'source',
  publishedAt,
  url: `https://example.org/${id}`,
  tags,
});

const items = [
  item('a', '2026-12-10', 'наука'),
  item('b', '2026-12-12', 'спорт'),
  item('c', '2026-12-11', 'политика', 'экономика'),
  item('d', '2026-12-09', 'наука', 'технологии'),
];

const opts = (over: Partial<RankOptions> = {}): RankOptions => ({ interests: [], likedIds: [], onlyMine: false, ...over });
const ids = (o: RankOptions) => rankNews(items, o).map((r) => r.item.id);

describe('rankNews (E1-FR8)', () => {
  it('AC-5: without interests the order is newest first and reasons say interests are not chosen', () => {
    expect(ids(opts())).toEqual(['b', 'c', 'a', 'd']);
    for (const r of rankNews(items, opts())) expect(r.reasons[0]).toMatch(/Интересы не выбраны/);
  });
  it('AC-1: items with topics from interests go first', () => {
    expect(ids(opts({ interests: ['наука'] }))).toEqual(['a', 'd', 'b', 'c']);
  });
  it('AC-2: a reason names the matched topic or says it is not in interests', () => {
    const [first, , third] = rankNews(items, opts({ interests: ['наука'] }));
    expect(first?.reasons[0]).toContain('наука');
    expect(third?.reasons[0]).toMatch(/не входит/);
  });
  it('AC-3: changing interests recalculates order and reasons', () => {
    expect(ids(opts({ interests: ['спорт'] }))[0]).toBe('b');
    expect(ids(opts({ interests: ['политика'] }))[0]).toBe('c');
  });
  it('AC-4: only my topics filters and the full feed returns when off', () => {
    expect(ids(opts({ interests: ['наука'], onlyMine: true }))).toEqual(['a', 'd']);
    expect(ids(opts({ interests: ['наука'], onlyMine: false }))).toHaveLength(4);
  });
  it('only my topics without interests leaves nothing', () => {
    expect(ids(opts({ onlyMine: true }))).toEqual([]);
  });
});

describe('adaptation by likes (E1-FR9, E1-FR10)', () => {
  it('AC-1: a like raises the topic and moves its news up', () => {
    expect(ids(opts())).toEqual(['b', 'c', 'a', 'd']);
    expect(ids(opts({ likedIds: ['a'] }))).toEqual(['a', 'd', 'b', 'c']);
  });
  it('AC-2: reasons mention the like effect only for the liked topic', () => {
    const ranked = rankNews(items, opts({ likedIds: ['a'] }));
    expect(ranked.find((r) => r.item.id === 'd')?.reasons.join(' ')).toMatch(/отметки «интересно»/);
    expect(ranked.find((r) => r.item.id === 'b')?.reasons.join(' ')).not.toMatch(/отметки «интересно»/);
  });
  it('AC-3: topics with more likes are above topics with fewer', () => {
    const more = [...items, item('e', '2026-12-01', 'спорт'), item('f', '2026-12-02', 'спорт')];
    const order = rankNews(more, opts({ likedIds: ['a', 'e', 'f'] })).map((r) => r.item.id);
    expect(order.indexOf('b')).toBeLessThan(order.indexOf('a'));
  });
  it('a like on one tag of a multi-tag news raises every tag of it', () => {
    expect(topicLikes(items, ['c'])).toEqual({ политика: 1, экономика: 1 });
  });
  it('unknown liked ids are ignored in weights', () => {
    expect(ids(opts({ likedIds: ['zzz'] }))).toEqual(ids(opts()));
  });
  it('FR10 AC-1/2: empty liked list restores interests-only order without like reasons', () => {
    const before = rankNews(items, opts({ interests: ['наука'], likedIds: ['b', 'b2'] }));
    const after = rankNews(items, opts({ interests: ['наука'] }));
    expect(before.find((r) => r.item.id === 'b')?.reasons.join(' ')).toMatch(/отметки/);
    expect(after.map((r) => r.reasons.join(' ')).join(' ')).not.toMatch(/отметки/);
    expect(after.map((r) => r.item.id)).toEqual(['a', 'd', 'b', 'c']);
  });
  it('an interest outweighs one like but not four', () => {
    expect(INTEREST_BONUS).toBe(3);
    expect(ids(opts({ interests: ['наука'], likedIds: ['b'] }))[0]).toBe('a');
  });
});

describe('newsTileState (E1-FR7 AC-4)', () => {
  it('loading, empty, no matching and ready', () => {
    expect(newsTileState(null, opts())).toEqual({ kind: 'loading' });
    expect(newsTileState([], opts())).toEqual({ kind: 'empty', reason: 'no-news' });
    expect(newsTileState(items, opts({ onlyMine: true }))).toEqual({ kind: 'empty', reason: 'no-matching' });
    expect(newsTileState(items, opts()).kind).toBe('ready');
  });
});

describe('normalizeLikedNews (ADR-002 amendment 2)', () => {
  it('keeps valid unique strings only', () => {
    expect(normalizeLikedNews(['a', 'a', '', 5, null, 'b', 'x'.repeat(201)])).toEqual(['a', 'b']);
  });
  it('returns an empty list for non-arrays and caps the length', () => {
    expect(normalizeLikedNews(undefined)).toEqual([]);
    expect(normalizeLikedNews({})).toEqual([]);
    expect(normalizeLikedNews(Array.from({ length: 600 }, (_, i) => `n${i}`))).toHaveLength(500);
  });
});
