import { describe, expect, it } from 'vitest';
import {
  HIDE_STEP,
  INTEREST_BONUS,
  newsTileState,
  normalizeHiddenNews,
  rankNews,
  topicHidden,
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

const opts = (over: Partial<RankOptions> = {}): RankOptions => ({ interests: [], hiddenIds: [], onlyMine: false, ...over });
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

describe('adaptation by hidden news (E1-FR12, E1-FR13)', () => {
  const sci = [...items, item('e', '2026-12-08', 'наука')];
  const order = (o: RankOptions, list = sci) => rankNews(list, o).map((r) => r.item.id);

  it('FR12 AC-2: hiding lowers the topic below the others and marks the entry hidden', () => {
    const base = opts({ interests: ['наука', 'спорт'] });
    expect(order(base)).toEqual(['b', 'a', 'd', 'e', 'c']);
    const hiddenB = rankNews(sci, { ...base, hiddenIds: ['b'] });
    expect(hiddenB.map((r) => r.item.id)).toEqual(['a', 'd', 'e', 'b', 'c']);
    expect(hiddenB.find((r) => r.item.id === 'b')?.hidden).toBe(true);
    expect(hiddenB.find((r) => r.item.id === 'a')?.hidden).toBe(false);
  });
  it('FR12 AC-3: restoring brings back the previous order', () => {
    const base = opts({ interests: ['наука'] });
    const hidden = order({ ...base, hiddenIds: ['a'] });
    expect(hidden).toEqual(order(base));
    expect(order({ ...base, hiddenIds: [] })).toEqual(order(base));
  });
  it('FR12 AC-4: reasons of the lowered topic name the hidden news', () => {
    const ranked = rankNews(sci, opts({ interests: ['наука'], hiddenIds: ['a'] }));
    expect(ranked.find((r) => r.item.id === 'e')?.reasons.join(' ')).toMatch(/скрыто новостей по теме — 1/);
    expect(ranked.find((r) => r.item.id === 'e')?.reasons.join(' ')).toContain('понижена');
    expect(ranked.find((r) => r.item.id === 'b')?.reasons.join(' ')).not.toMatch(/скрыто/);
  });
  it('FR12 AC-5: weight never goes below 0, a topic outside interests keeps its order', () => {
    const many = [item('s1', '2026-12-01', 'спорт'), item('s2', '2026-12-02', 'спорт'), item('s3', '2026-12-03', 'спорт'), item('s4', '2026-12-04', 'спорт'), item('s5', '2026-12-05', 'спорт'), item('p', '2026-12-06', 'политика')];
    const base = opts({ interests: ['спорт'] });
    const three = rankNews(many, { ...base, hiddenIds: ['s1', 's2', 's3'] }).map((r) => r.score);
    const five = rankNews(many, { ...base, hiddenIds: ['s1', 's2', 's3', 's4', 's5'] }).map((r) => r.score);
    expect(Math.min(...five)).toBe(0);
    expect(three.some((x) => x === 0)).toBe(true);
    expect(five.every((x) => x >= 0)).toBe(true);
    expect(order(opts({ hiddenIds: ['b'] }), items)).toEqual(order(opts(), items));
  });
  it('FR12 AC-6: a topic with more hidden news is below a topic with fewer', () => {
    const list = [item('x1', '2026-12-01', 'наука'), item('x2', '2026-12-02', 'наука'), item('y1', '2026-12-03', 'спорт'), item('y2', '2026-12-04', 'спорт')];
    const out = order(opts({ interests: ['наука', 'спорт'], hiddenIds: ['x1', 'x2', 'y1'] }), list);
    expect(out.indexOf('y2')).toBeLessThan(out.indexOf('x1'));
  });
  it('a hidden multi-tag news lowers every tag of it', () => {
    expect(topicHidden(items, ['c'])).toEqual({ политика: 1, экономика: 1 });
  });
  it('unknown hidden ids are ignored in weights', () => {
    expect(order(opts({ hiddenIds: ['zzz'] }), items)).toEqual(order(opts(), items));
  });
  it('FR13 AC-1/2: empty hidden list restores interests-only order without hidden reasons', () => {
    const before = rankNews(sci, opts({ interests: ['наука'], hiddenIds: ['a', 'd'] }));
    const after = rankNews(sci, opts({ interests: ['наука'] }));
    expect(before.map((r) => r.reasons.join(' ')).join(' ')).toMatch(/скрыто новостей/);
    expect(after.map((r) => r.reasons.join(' ')).join(' ')).not.toMatch(/скрыто/);
    expect(after.map((r) => r.item.id)).toEqual(['a', 'd', 'e', 'b', 'c']);
  });
  it('interest bonus is 3 and the step is 1', () => {
    expect(INTEREST_BONUS).toBe(3);
    expect(HIDE_STEP).toBe(1);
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

describe('normalizeHiddenNews (ADR-002 amendment 3)', () => {
  it('keeps valid unique strings only', () => {
    expect(normalizeHiddenNews(['a', 'a', '', 5, null, 'b', 'x'.repeat(201)])).toEqual(['a', 'b']);
  });
  it('returns an empty list for non-arrays and caps the length', () => {
    expect(normalizeHiddenNews(undefined)).toEqual([]);
    expect(normalizeHiddenNews({})).toEqual([]);
    expect(normalizeHiddenNews(Array.from({ length: 600 }, (_, i) => `n${i}`))).toHaveLength(500);
  });
});
