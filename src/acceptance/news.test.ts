import { describe, expect, it } from 'vitest';
import { NEWS_ITEMS } from '../content/news';
import { HIDE_STEP, INTEREST_BONUS, newsTileState, primaryTopic, rankNews, type NewsTileState } from '../domain/news';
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
    hiddenIds: state.hiddenNews ?? [],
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
    expect(newsTileSource).toContain("h4', {}, link(item, item.title)");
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
  it('E1-FR7 AC-4: loading before data, empty without news, source failure has a retry and an identified archive mode', async () => {
    const opts = { interests: [], hiddenIds: [], onlyMine: false };
    expect(newsTileState(null, opts).kind).toBe('loading');
    expect(newsTileState([], opts)).toEqual({ kind: 'empty', reason: 'no-news' });
    expect(await new StaticNewsSource(NEWS_ITEMS).load()).toHaveLength(NEWS_ITEMS.length);
    expect(newsTileSource).toContain('news-source-error');
    expect(newsTileSource).toContain('news-retry');
    expect(newsTileSource).toContain('Показаны архивные публикации');
  });
});

const saved = (store: Store, interests: string[]) => store.saveProfile('1990-05-15', interests);
const idOf = (substring: string) => NEWS_ITEMS.find((n) => n.id.includes(substring))!.id;
const SILUANOV = idOf('siluanov');
const RAIFFEISEN = idOf('raiffeisen');
const BLACK_HOLES = idOf('black-holes');
const VOYAGER = idOf('voyager');
const MWS = idOf('mws');
const FLU = idOf('flu');
const reasonsText = (store: Store, id: string, onlyMine = false) => entries(store, onlyMine).find((e) => e.item.id === id)!.reasons.join(' ');

describe('E1-FR11 feed by interests with "why"', () => {
  it('E1-FR11 AC-1: news with topics from interests are above the others', () => {
    const store = boot(new FakeKv());
    saved(store, ['наука']);
    const list = entries(store);
    const lastMine = list.map((e) => e.item.tags.includes('наука')).lastIndexOf(true);
    const firstOther = list.findIndex((e) => !e.item.tags.includes('наука'));
    expect(lastMine).toBeLessThan(firstOther);
  });
  it('E1-FR11 AC-2: each card has a short "why" naming the topic and the interests', () => {
    const store = boot(new FakeKv());
    saved(store, ['спорт']);
    const list = entries(store);
    const sport = list.find((e) => e.item.tags.includes('спорт'))!;
    expect(sport.reasons.join(' ')).toContain('«спорт»');
    expect(sport.reasons.join(' ')).toContain('интересах');
    expect(list.every((e) => e.reasons.length > 0)).toBe(true);
  });
  it('E1-FR11 AC-2: a topic lowered by hidden news says so in the "why"', () => {
    const store = boot(new FakeKv());
    saved(store, ['экономика']);
    expect(reasonsText(store, RAIFFEISEN)).not.toContain('понижена');
    store.hideNews(SILUANOV);
    expect(reasonsText(store, RAIFFEISEN)).toContain('«экономика» понижена: скрыто новостей по теме — 1');
  });
  it('E1-FR11 AC-3: changing interests recalculates order and "why" at once', () => {
    const store = boot(new FakeKv());
    saved(store, ['спорт']);
    const before = ids(store);
    saved(store, ['здоровье']);
    const after = entries(store);
    expect(after.map((e) => e.item.id)).not.toEqual(before);
    expect(after[0]!.item.tags).toContain('здоровье');
    expect(after[0]!.reasons.join(' ')).toContain('здоровье');
  });
  it('E1-FR11 AC-4: only my topics keeps matching news, the full feed returns when off', () => {
    const store = boot(new FakeKv());
    saved(store, ['культура', 'здоровье']);
    const mine = entries(store, true);
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((e) => e.item.tags.some((t) => ['культура', 'здоровье'].includes(t)))).toBe(true);
    expect(entries(store, false)).toHaveLength(NEWS_ITEMS.length);
    expect(feed(boot(new FakeKv()), true)).toEqual({ kind: 'empty', reason: 'no-matching' });
    expect(newsTileSource).toContain('news-tab-all');
    expect(newsTileSource).toContain('news-tab-mine');
  });
  it('E1-FR11 AC-5: without interests the order is newest first and "why" says interests are not chosen', () => {
    const list = entries(boot(new FakeKv()));
    const dates = list.map((e) => e.item.publishedAt);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(list.every((e) => e.reasons[0]!.includes('Интересы не выбраны'))).toBe(true);
  });
});

describe('E1-FR12 "not interesting"', () => {
  it('E1-FR12 AC-1: a card has "Не интересно" and no "Интересно" action', () => {
    expect(newsTileSource).toContain("'Не интересно'");
    expect(newsTileSource).toContain("'news-hide'");
    expect(newsTileSource).not.toContain("'Интересно'");
    expect(newsTileSource).not.toContain('news-like');
    expect(newsTileSource).not.toContain('likeNews');
  });
  it('E1-FR12 AC-2: hiding leaves a muted stub with "Отменить", lowers the topic by HIDE_STEP and re-sorts at once', () => {
    const store = boot(new FakeKv());
    saved(store, ['экономика', 'технологии']);
    const before = ids(store);
    expect(before.indexOf(RAIFFEISEN)).toBeLessThan(before.indexOf(MWS));
    const scoreBefore = entries(store).find((e) => e.item.id === RAIFFEISEN)!.score;
    store.hideNews(SILUANOV);
    const after = entries(store);
    const stub = after.find((e) => e.item.id === SILUANOV)!;
    expect(stub.hidden).toBe(true);
    expect(after.find((e) => e.item.id === RAIFFEISEN)!.score).toBe(scoreBefore - HIDE_STEP);
    const order = after.map((e) => e.item.id);
    expect(order.indexOf(RAIFFEISEN)).toBeGreaterThan(order.indexOf(MWS));
    expect(newsTileSource).toContain('Скрыто, таких новостей будет меньше');
    expect(newsTileSource).toContain("'data-test': 'news-hidden-stub'");
    expect(newsTileSource).toContain("'news-undo'");
    expect(newsTileSource).toContain('store.hideNews(item.id, item.tags)');
  });
  it('E1-FR12 AC-2: the hidden state comes from the store, the tile keeps no copy', () => {
    expect(newsTileSource).toContain('state.hiddenNews');
    expect(newsTileSource).not.toMatch(/let hidden/);
    expect(newsTileSource).not.toContain('new Set');
  });
  it('keeps the penalty when a hidden article leaves the RSS window, including after reload', () => {
    const kv = new FakeKv();
    const store = boot(kv);
    saved(store, ['экономика']);
    store.hideNews(SILUANOV, ['экономика']);
    const remaining = NEWS_ITEMS.filter(({ id }) => id !== SILUANOV);
    const rank = ({ state }: ReturnType<Store['getView']>) => rankNews(remaining, {
      interests: state.profile?.interests ?? [], hiddenIds: state.hiddenNews ?? [],
      hiddenTopics: state.hiddenNewsTopics, onlyMine: false,
    }).find(({ item }) => item.id === RAIFFEISEN)?.score;
    const restarted = boot(kv);
    expect(rank(restarted.getView())).toBe(2);
    restarted.restoreNews(SILUANOV);
    expect(rank(boot(kv).getView())).toBe(3);
  });
  it('E1-FR12 AC-3: "Отменить" returns the news and the topic weight as before hiding', () => {
    const store = boot(new FakeKv());
    saved(store, ['экономика', 'технологии']);
    const before = entries(store);
    store.hideNews(SILUANOV);
    expect(entries(store)).not.toEqual(before);
    store.restoreNews(SILUANOV);
    expect(entries(store)).toEqual(before);
    expect(store.getView().state.hiddenNews).toBeUndefined();
    expect(newsTileSource).toContain('store.restoreNews(item.id)');
  });
  it('E1-FR12 AC-4: the "why" of the topic names the lowering, and stops after "Отменить"', () => {
    const store = boot(new FakeKv());
    saved(store, ['экономика']);
    store.hideNews(SILUANOV);
    expect(reasonsText(store, RAIFFEISEN)).toContain('понижена');
    store.restoreNews(SILUANOV);
    expect(reasonsText(store, RAIFFEISEN)).not.toContain('понижена');
  });
  it('E1-FR12 AC-5: the topic weight never goes below 0 and the news is still hidden', () => {
    const store = boot(new FakeKv());
    saved(store, ['экономика']);
    const econ = NEWS_ITEMS.filter((n) => n.tags.includes('экономика')).map((n) => n.id);
    expect(econ.length).toBe(INTEREST_BONUS + 1);
    for (const id of econ.slice(0, INTEREST_BONUS)) store.hideNews(id);
    const atZero = entries(store);
    const rest = (list: typeof atZero) => list.filter((e) => !e.item.tags.includes('экономика')).map((e) => e.item.id);
    expect(atZero.filter((e) => e.item.tags.includes('экономика') && !e.hidden).map((e) => e.score)).toEqual([0]);
    store.hideNews(econ[INTEREST_BONUS]!);
    const below = entries(store);
    expect(below.every((e) => e.score >= 0)).toBe(true);
    expect(below.filter((e) => e.item.tags.includes('экономика')).every((e) => e.hidden)).toBe(true);
    expect(rest(below)).toEqual(rest(atZero));
  });
  it('E1-FR12 AC-5: a topic outside interests has weight 0 and hiding changes only the hidden news', () => {
    const store = boot(new FakeKv());
    const before = ids(store);
    const sport = NEWS_ITEMS.find((n) => n.tags[0] === 'спорт')!;
    store.hideNews(sport.id);
    const after = entries(store);
    expect(after.map((e) => e.item.id)).toEqual(before);
    expect(after.find((e) => e.item.id === sport.id)!.hidden).toBe(true);
    expect(after.every((e) => e.score === 0)).toBe(true);
  });
  it('E1-FR12 AC-6: topics with more hidden news are shown below topics with fewer', () => {
    const store = boot(new FakeKv());
    saved(store, ['экономика', 'наука']);
    store.hideNews(SILUANOV);
    store.hideNews(BLACK_HOLES);
    store.hideNews(VOYAGER);
    const order = ids(store);
    expect(order.indexOf(RAIFFEISEN)).toBeLessThan(order.indexOf(FLU));
  });
  it('E1-FR12 AC-7: after a reload hidden news, weights, order and "why" are the same', () => {
    const kv = new FakeKv();
    const first = boot(kv);
    saved(first, ['экономика', 'наука']);
    first.hideNews(SILUANOV);
    first.hideNews(BLACK_HOLES);
    const before = entries(first);
    const reloaded = boot(kv);
    expect(reloaded.getView().state.hiddenNews).toEqual([SILUANOV, BLACK_HOLES]);
    expect(entries(reloaded)).toEqual(before);
  });
  it('hiding the same news twice changes nothing', () => {
    const store = boot(new FakeKv());
    store.hideNews(SILUANOV);
    const once = entries(store);
    store.hideNews(SILUANOV);
    expect(entries(store)).toEqual(once);
  });
});

describe('E1-FR13 reset adaptation', () => {
  function adapted(kv: KeyValueStore) {
    const store = boot(kv);
    saved(store, ['экономика']);
    return store;
  }
  it('E1-FR13 AC-1: reset returns hidden news and initial weights, order is by interests only', () => {
    const store = adapted(new FakeKv());
    saved(store, ['экономика', 'технологии']);
    const base = entries(store);
    store.hideNews(SILUANOV);
    store.hideNews(RAIFFEISEN);
    expect(ids(store)).not.toEqual(base.map((e) => e.item.id));
    expect(store.resetAdaptation()).toBe(true);
    expect(entries(store)).toEqual(base);
    expect(entries(store).some((e) => e.hidden)).toBe(false);
  });
  it('E1-FR13 AC-2: after reset "why" no longer mentions hiding, interests stay', () => {
    const store = adapted(new FakeKv());
    store.hideNews(SILUANOV);
    store.resetAdaptation();
    expect(entries(store).some((e) => e.reasons.join(' ').includes('понижена'))).toBe(false);
    expect(store.getView().state.profile?.interests).toEqual(['экономика']);
  });
  it('E1-FR13 AC-3: with nothing hidden reset changes nothing and says there is nothing to reset', () => {
    const store = adapted(new FakeKv());
    const before = entries(store);
    expect(store.resetAdaptation()).toBe(false);
    expect(entries(store)).toEqual(before);
    expect(newsTileSource).toContain('Сбрасывать нечего: скрытых новостей нет');
  });
  it('E1-FR13 AC-4: after reset and reload the weights stay initial and old hidden news do not return', () => {
    const kv = new FakeKv();
    const store = adapted(kv);
    const base = entries(store);
    store.hideNews(SILUANOV);
    store.resetAdaptation();
    const reloaded = boot(kv);
    expect(reloaded.getView().state.hiddenNews).toBeUndefined();
    expect(entries(reloaded)).toEqual(base);
    expect(JSON.parse(kv.data.get(STORAGE_KEY)!).state.hiddenNews).toBeUndefined();
  });
  it('after "Отменить" and a reload the weights are initial too', () => {
    const kv = new FakeKv();
    const store = adapted(kv);
    const base = entries(store);
    store.hideNews(SILUANOV);
    store.restoreNews(SILUANOV);
    expect(entries(boot(kv))).toEqual(base);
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

describe('"Как проверить" (T14)', () => {
  it('interests, feed with reasons, hide, shift, reload, undo, reset, original order', () => {
    const kv = new FakeKv();
    const s = boot(kv);

    saved(s, ['экономика', 'технологии']);
    const withInterests = entries(s);
    expect(withInterests[0]!.item.tags).toEqual(expect.arrayContaining(['технологии', 'экономика']));
    expect(withInterests[0]!.reasons.join(' ')).toContain('«');

    s.hideNews(SILUANOV);
    const adaptedList = entries(s);
    expect(adaptedList.map((e) => e.item.id)).not.toEqual(withInterests.map((e) => e.item.id));
    expect(adaptedList.find((e) => e.item.id === SILUANOV)!.hidden).toBe(true);

    const reloaded = boot(kv);
    expect(entries(reloaded)).toEqual(adaptedList);

    reloaded.restoreNews(SILUANOV);
    expect(entries(reloaded)).toEqual(withInterests);

    reloaded.hideNews(SILUANOV);
    expect(reloaded.resetAdaptation()).toBe(true);
    expect(entries(boot(kv))).toEqual(withInterests);
    expect(JSON.parse(kv.data.get(STORAGE_KEY)!).state.hiddenNews).toBeUndefined();
  });
});

describe('card topic and "why" use one source of choice (QA, E1-BR4)', () => {
  const mentioned = (reasons: readonly string[]): string[] => reasons.flatMap((r) => [...r.matchAll(/«([^»]+)»/g)].map((m) => m[1]!));

  const interestSets: string[][] = [[]];
  for (let mask = 1; mask < 1 << INTEREST_TOPICS.length; mask += 1) {
    interestSets.push(INTEREST_TOPICS.filter((_, i) => mask & (1 << i)));
  }
  const hiddenSets: string[][] = [
    [],
    [NEWS_ITEMS[0]!.id],
    NEWS_ITEMS.filter((n) => n.tags.includes('экономика')).map((n) => n.id),
    NEWS_ITEMS.filter((n) => n.tags.includes('наука')).map((n) => n.id),
    NEWS_ITEMS.map((n) => n.id),
  ];

  it('the topic shown on a card is the only topic named in its "why", for every interest and hidden combination', () => {
    for (const interests of interestSets) {
      for (const hiddenIds of hiddenSets) {
        for (const e of rankNews(NEWS_ITEMS, { interests, hiddenIds, onlyMine: false })) {
          expect(e.item.tags, e.item.id).toContain(e.topic);
          for (const tag of mentioned(e.reasons)) expect(tag, `${e.item.id} ${interests} ${hiddenIds.length}`).toBe(e.topic);
        }
      }
    }
  });
  it('a multi-tag news shows the tag that drove its position, not just the first one', () => {
    const nvidia = NEWS_ITEMS.find((n) => n.id.startsWith('cnews'))!;
    expect(nvidia.tags[0]).toBe('технологии');
    const [entry] = rankNews([nvidia], { interests: ['экономика'], hiddenIds: [], onlyMine: false });
    expect(entry!.topic).toBe('экономика');
    expect(entry!.reasons[0]).toContain('«экономика»');
    expect(entry!.reasons.join(' ')).not.toContain('технологии');
  });
  it('without interests and hidden news the topic is the first tag', () => {
    for (const e of rankNews(NEWS_ITEMS, { interests: [], hiddenIds: [], onlyMine: false })) {
      expect(e.topic).toBe(primaryTopic(e.item));
    }
  });
  it('the news tile renders the ranked topic, and uses it for the placeholder', () => {
    expect(newsTileSource).toContain("{ 'data-test': 'news-topic' }, topic)");
    expect(newsTileSource).toContain('imageNode(item, topic)');
    expect(newsTileSource).not.toContain('primaryTopic');
  });
});
