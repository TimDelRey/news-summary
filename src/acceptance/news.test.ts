import { describe, expect, it } from 'vitest';
import { NEWS_ITEMS } from '../content/news';
import { newsTileState, primaryTopic, rankNews, type NewsTileState } from '../domain/news';
import { INTEREST_TOPICS } from '../domain/profile';
import { FixedClock } from '../state/clock';
import { LocalStorageStorage, STORAGE_KEY, type KeyValueStore } from '../state/localStorageStorage';
import { StaticNewsSource } from '../state/newsSource';
import { createStore } from '../state/store';
import newsTileSource from '../ui/newsTile.ts?raw';
import acceptanceJournal from '../../design/WP-20261213-006/dev/acceptance.md?raw';

class FakeKv implements KeyValueStore {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

const boot = (kv: KeyValueStore) =>
  createStore({ clock: new FixedClock('2026-12-13'), storage: new LocalStorageStorage(kv) });

type Store = ReturnType<typeof boot>;

function feed(store: Store, onlyMine = false): NewsTileState {
  const { state } = store.getView();
  return newsTileState(NEWS_ITEMS, {
    interests: state.profile?.interests ?? [],
    likedIds: state.likedNews ?? [],
    onlyMine,
  });
}

function entries(store: Store, onlyMine = false) {
  const tile = feed(store, onlyMine);
  if (tile.kind !== 'ready') throw new Error(tile.kind);
  return tile.entries;
}

const ids = (store: Store, onlyMine = false) => entries(store, onlyMine).map((e) => e.item.id);
const byTopic = (topic: string) => NEWS_ITEMS.filter((n) => n.tags.includes(topic));
const firstWith = (topic: string) => byTopic(topic)[0]!;

describe('E1-FR7 news cards', () => {
  it('E1-FR7 AC-1: 10-15 cards, each with title, source, topic and an image or a topic placeholder', () => {
    const list = entries(boot(new FakeKv()));
    expect(list.length).toBeGreaterThanOrEqual(10);
    expect(list.length).toBeLessThanOrEqual(15);
    for (const { item } of list) {
      expect(item.title).toBeTruthy();
      expect(item.source).toBeTruthy();
      expect(primaryTopic(item)).toBeTruthy();
      expect(Boolean(item.imageUrl) || primaryTopic(item) !== '').toBe(true);
    }
    expect(newsTileSource).toContain('news-image');
  });
  it('E1-FR7 AC-2: the title is a link to the original over https, opened safely', () => {
    expect(NEWS_ITEMS.every((n) => n.url.startsWith('https://'))).toBe(true);
    expect(newsTileSource).toContain("h3', {}, link(item, item.title)");
    expect(newsTileSource).toContain("target: '_blank'");
    expect(newsTileSource).toContain("rel: 'noopener noreferrer'");
    expect(newsTileSource).not.toContain('innerHTML');
    expect(newsTileSource).toContain("referrerpolicy: 'no-referrer'");
  });
  it('E1-FR7 AC-3: no image or a failed image gives a topic placeholder, the card stays whole', () => {
    expect(NEWS_ITEMS.some((n) => !n.imageUrl)).toBe(true);
    expect(newsTileSource).toContain('if (!item.imageUrl) return placeholder(topic)');
    expect(newsTileSource).toContain("img.addEventListener('error'");
  });
  it('E1-FR7 AC-4: loading before data, empty without news, a source error leaves the tile empty', async () => {
    const opts = { interests: [], likedIds: [], onlyMine: false };
    expect(newsTileState(null, opts).kind).toBe('loading');
    expect(newsTileState([], opts)).toEqual({ kind: 'empty', reason: 'no-news' });
    expect(await new StaticNewsSource(NEWS_ITEMS).load()).toHaveLength(NEWS_ITEMS.length);
    expect(newsTileSource).toContain('.catch(() => (items = []))');
  });
});

describe('E1-FR8 personalization', () => {
  it('E1-FR8 AC-1: news with topics from interests are above the others', () => {
    const store = boot(new FakeKv());
    store.saveProfile('1990-05-15', ['наука']);
    const list = entries(store);
    const lastMine = list.map((e) => e.item.tags.includes('наука')).lastIndexOf(true);
    const firstOther = list.findIndex((e) => !e.item.tags.includes('наука'));
    expect(lastMine).toBeLessThan(firstOther);
  });
  it('E1-FR8 AC-2: each card has a short "why" naming the topic and the data', () => {
    const store = boot(new FakeKv());
    store.saveProfile('1990-05-15', ['спорт']);
    const list = entries(store);
    const sport = list.find((e) => e.item.tags.includes('спорт'))!;
    expect(sport.reasons.join(' ')).toContain('спорт');
    expect(sport.reasons.join(' ')).toContain('интересах');
    expect(list.every((e) => e.reasons.length > 0)).toBe(true);
  });
  it('E1-FR8 AC-3: changing interests recalculates order and "why" at once', () => {
    const store = boot(new FakeKv());
    store.saveProfile('1990-05-15', ['спорт']);
    const before = ids(store);
    store.saveProfile('1990-05-15', ['здоровье']);
    const after = entries(store);
    expect(after.map((e) => e.item.id)).not.toEqual(before);
    expect(after[0]!.item.tags).toContain('здоровье');
    expect(after[0]!.reasons.join(' ')).toContain('здоровье');
  });
  it('E1-FR8 AC-4: only my topics keeps matching news and the full feed returns when off', () => {
    const store = boot(new FakeKv());
    store.saveProfile('1990-05-15', ['культура', 'здоровье']);
    const mine = entries(store, true);
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((e) => e.item.tags.some((t) => ['культура', 'здоровье'].includes(t)))).toBe(true);
    expect(entries(store, false)).toHaveLength(NEWS_ITEMS.length);
  });
  it('E1-FR8 AC-4: only my topics without interests shows the empty state', () => {
    expect(feed(boot(new FakeKv()), true)).toEqual({ kind: 'empty', reason: 'no-matching' });
  });
  it('E1-FR8 AC-5: without interests the order is newest first and "why" says interests are not chosen', () => {
    const list = entries(boot(new FakeKv()));
    const dates = list.map((e) => e.item.publishedAt);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(list.every((e) => e.reasons[0]!.includes('Интересы не выбраны'))).toBe(true);
  });
});

describe('E1-FR9 "interesting" marks', () => {
  it('E1-FR9 AC-1: a mark raises the topic and moves its news up at once', () => {
    const store = boot(new FakeKv());
    const target = firstWith('культура');
    const before = ids(store).indexOf(target.id);
    expect(before).toBeGreaterThan(0);
    store.likeNews(target.id);
    expect(ids(store).indexOf(target.id)).toBe(0);
  });
  it('E1-FR9 AC-2: "why" says the mark influenced the order', () => {
    const store = boot(new FakeKv());
    store.likeNews(firstWith('наука').id);
    const sci = entries(store).find((e) => e.item.tags.includes('наука'))!;
    expect(sci.reasons.join(' ')).toContain('отметки «интересно»');
    const other = entries(store).find((e) => !e.item.tags.includes('наука') && !e.item.tags.includes('технологии'))!;
    expect(other.reasons.join(' ')).not.toContain('отметки «интересно»');
  });
  it('E1-FR9 AC-3: topics with more marks are above topics with fewer', () => {
    const store = boot(new FakeKv());
    for (const n of byTopic('происшествия')) store.likeNews(n.id);
    store.likeNews(firstWith('спорт').id);
    const list = ids(store);
    const incident = list.indexOf(firstWith('происшествия').id);
    const sport = list.indexOf(byTopic('спорт').find((n) => n.tags.length === 1)!.id);
    expect(incident).toBeLessThan(sport);
  });
  it('E1-FR9 AC-4: after a reload the marks, order and "why" are the same', () => {
    const kv = new FakeKv();
    const first = boot(kv);
    first.saveProfile('1990-05-15', ['наука']);
    first.likeNews(firstWith('спорт').id);
    first.likeNews(firstWith('экономика').id);
    const before = entries(first);
    const reloaded = boot(kv);
    expect(reloaded.getView().state.likedNews).toEqual(first.getView().state.likedNews);
    expect(entries(reloaded)).toEqual(before);
  });
  it('a repeated mark of the same news changes nothing', () => {
    const store = boot(new FakeKv());
    store.likeNews(firstWith('спорт').id);
    const once = entries(store);
    store.likeNews(firstWith('спорт').id);
    expect(entries(store)).toEqual(once);
  });
});

describe('E1-FR10 reset adaptation', () => {
  function adapted(kv: KeyValueStore) {
    const store = boot(kv);
    store.saveProfile('1990-05-15', ['наука']);
    return store;
  }
  it('E1-FR10 AC-1: reset returns weights to initial and the order to interests only', () => {
    const store = adapted(new FakeKv());
    const base = ids(store);
    for (const n of byTopic('экономика')) store.likeNews(n.id);
    expect(ids(store)).not.toEqual(base);
    expect(store.resetAdaptation()).toBe(true);
    expect(ids(store)).toEqual(base);
  });
  it('E1-FR10 AC-2: after reset "why" no longer mentions marks, interests stay', () => {
    const store = adapted(new FakeKv());
    store.likeNews(firstWith('спорт').id);
    store.resetAdaptation();
    expect(entries(store).some((e) => e.reasons.join(' ').includes('отметки «интересно»'))).toBe(false);
    expect(store.getView().state.profile?.interests).toEqual(['наука']);
  });
  it('E1-FR10 AC-3: with no marks reset changes nothing and reports there is nothing to reset', () => {
    const store = adapted(new FakeKv());
    const before = entries(store);
    expect(store.resetAdaptation()).toBe(false);
    expect(entries(store)).toEqual(before);
    expect(newsTileSource).toContain('Сбрасывать нечего');
  });
  it('E1-FR10 AC-4: after reset and reload the weights stay initial and old marks do not return', () => {
    const kv = new FakeKv();
    const store = adapted(kv);
    const base = entries(store);
    store.likeNews(firstWith('спорт').id);
    store.resetAdaptation();
    const reloaded = boot(kv);
    expect(reloaded.getView().state.likedNews).toBeUndefined();
    expect(entries(reloaded)).toEqual(base);
  });
});

describe('E1-BR3 only real news', () => {
  it('E1-BR3: every item has an original link and is recorded as manually verified in the journal', () => {
    expect(acceptanceJournal).toContain('Дата проверки: 2026-12-13');
    for (const n of NEWS_ITEMS) {
      expect(n.url.startsWith('https://')).toBe(true);
      expect(acceptanceJournal, n.id).toContain(n.url);
    }
  });
});

describe('"Как проверить" (T12)', () => {
  it('interests, feed rebuilt with reasons, mark, shift, reload, reset, original order', () => {
    const kv = new FakeKv();
    const s = boot(kv);
    const initial = ids(s);

    s.saveProfile('1990-05-15', ['политика']);
    const withInterests = entries(s);
    expect(withInterests[0]!.item.tags).toContain('политика');
    expect(withInterests[0]!.reasons.join(' ')).toContain('политика');

    for (const n of byTopic('экономика')) s.likeNews(n.id);
    const adaptedList = entries(s);
    expect(adaptedList.map((e) => e.item.id)).not.toEqual(withInterests.map((e) => e.item.id));

    const reloaded = boot(kv);
    expect(entries(reloaded)).toEqual(adaptedList);

    expect(reloaded.resetAdaptation()).toBe(true);
    expect(ids(reloaded)).toEqual(withInterests.map((e) => e.item.id));
    expect(ids(boot(kv))).toEqual(withInterests.map((e) => e.item.id));
    expect(initial).not.toEqual(ids(reloaded));
    expect(JSON.parse(kv.data.get(STORAGE_KEY)!).state.likedNews).toBeUndefined();
  });
});

describe('card topic and "why" use one source of choice (QA, E1-BR4: interests only)', () => {
  const mentioned = (reasons: readonly string[]): string[] =>
    reasons.flatMap((r) => [
      ...[...r.matchAll(/«([^»]+)»/g)].map((m) => m[1]!).filter((t) => t !== 'интересно'),
      ...[...r.matchAll(/по теме: (.+?) \(/g)].map((m) => m[1]!),
    ]);

  const interestSets: string[][] = [[]];
  for (let mask = 1; mask < 1 << INTEREST_TOPICS.length; mask += 1) {
    interestSets.push(INTEREST_TOPICS.filter((_, i) => mask & (1 << i)));
  }
  const likeSets: string[][] = [
    [],
    [NEWS_ITEMS[0]!.id],
    NEWS_ITEMS.filter((n) => n.tags.includes('экономика')).map((n) => n.id),
    NEWS_ITEMS.filter((n) => n.tags.includes('наука')).map((n) => n.id),
    NEWS_ITEMS.map((n) => n.id),
  ];

  it('the topic shown on a card is the only topic named in its "why", for every interest and like combination', () => {
    for (const interests of interestSets) {
      for (const likedIds of likeSets) {
        for (const e of rankNews(NEWS_ITEMS, { interests, likedIds, onlyMine: false })) {
          expect(e.item.tags, e.item.id).toContain(e.topic);
          for (const tag of mentioned(e.reasons)) expect(tag, `${e.item.id} ${interests} ${likedIds.length}`).toBe(e.topic);
        }
      }
    }
  });
  it('a multi-tag news shows the tag that drove its position, not just the first one', () => {
    const nvidia = NEWS_ITEMS.find((n) => n.id.startsWith('cnews'))!;
    expect(nvidia.tags[0]).toBe('технологии');
    const [entry] = rankNews([nvidia], { interests: ['экономика'], likedIds: [], onlyMine: false });
    expect(entry!.topic).toBe('экономика');
    expect(entry!.reasons[0]).toContain('«экономика»');
    expect(entry!.reasons.join(' ')).not.toContain('технологии');
  });
  it('without interests and marks the topic is the first tag', () => {
    for (const e of rankNews(NEWS_ITEMS, { interests: [], likedIds: [], onlyMine: false })) {
      expect(e.topic).toBe(primaryTopic(e.item));
    }
  });
  it('the news tile renders the ranked topic, and uses it for the placeholder', () => {
    expect(newsTileSource).toContain("{ 'data-test': 'news-topic' }, topic)");
    expect(newsTileSource).toContain('imageNode(item, topic)');
    expect(newsTileSource).not.toContain('primaryTopic');
  });
});
