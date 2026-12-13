import { NEWS_FEEDS } from '../content/newsFeeds';
import type { NewsItem } from '../domain/news';

export interface NewsSource {
  load(): Promise<readonly NewsItem[] | NewsResult>;
}

export class StaticNewsSource implements NewsSource {
  constructor(private readonly items: readonly NewsItem[]) {}

  load(): Promise<readonly NewsItem[]> {
    return Promise.resolve(this.items);
  }
}

export interface NewsResult {
  items: readonly NewsItem[];
  unavailable: readonly string[];
}

type Feed = typeof NEWS_FEEDS[number];

function webUrl(value: string | null | undefined, base: string): URL | undefined {
  if (!value) return;
  try {
    const url = new URL(value, base);
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) {
      url.protocol = 'https:';
      return url;
    }
  } catch {
    return;
  }
}

function topicFor(entry: Element): string {
  const categories = [...entry.querySelectorAll('category')].map((node) => node.textContent).join(' ').toLowerCase();
  if (/спорт|sport/.test(categories)) return 'спорт';
  if (/экономик|бизнес|econom/.test(categories)) return 'экономика';
  if (/здоров|зож|медицин/.test(categories)) return 'здоровье';
  if (/наук|science|космос/.test(categories)) return 'наука';
  if (/технолог|tech|интернет/.test(categories)) return 'технологии';
  if (/культур|кино|музык/.test(categories)) return 'культура';
  if (/силов|кримин|происшеств/.test(categories)) return 'происшествия';
  if (/россия|мир|политик|бывший ссср/.test(categories)) return 'политика';
  return '';
}

export function parseNewsFeed(bytes: ArrayBuffer, feed: Feed): NewsItem[] {
  const declaration = new TextDecoder().decode(bytes.slice(0, 256));
  const charset = declaration.match(/encoding=["']([^"']+)["']/i)?.[1];
  const xml = new DOMParser().parseFromString(new TextDecoder(charset).decode(bytes), 'text/xml');
  if (xml.querySelector('parsererror') || xml.documentElement.localName !== 'rss') throw new Error('Invalid RSS');

  const items: NewsItem[] = [];
  for (const entry of xml.querySelectorAll('channel > item')) {
    const title = entry.querySelector('title')?.textContent?.trim();
    const url = webUrl(entry.querySelector('link')?.textContent?.trim(), feed.url);
    const published = Date.parse(entry.querySelector('pubDate')?.textContent ?? '');
    if (!title || !url || !Number.isFinite(published)) continue;
    const publisher = new URL(feed.url).hostname.replace(/^www\./, '');
    if (url.hostname.replace(/^www\./, '') !== publisher) continue;
    const articleUrl = url.href;
    url.search = '';
    url.hash = '';
    const id = url.href;
    if (id.length > 200) continue;
    const media = [...entry.getElementsByTagNameNS('http://search.yahoo.com/mrss/', '*')]
      .find((node) => node.localName === 'thumbnail' || node.getAttribute('medium') === 'image' || node.getAttribute('type')?.startsWith('image/'));
    const enclosure = entry.querySelector('enclosure[type^="image/"]');
    const imageUrl = webUrl(media?.getAttribute('url') ?? enclosure?.getAttribute('url'), feed.url)?.href;
    const topic = 'topic' in feed ? feed.topic : topicFor(entry);
    items.push({ id, title, source: feed.source, publishedAt: new Date(published).toISOString().slice(0, 10), url: articleUrl, imageUrl, tags: topic ? [topic] : [] });
    if (items.length >= 30) break;
  }
  return items;
}

export class RssNewsSource implements NewsSource {
  async load(): Promise<NewsResult> {
    const results = await Promise.all(NEWS_FEEDS.map(async (feed): Promise<NewsResult> => {
      try {
        const response = await fetch(`/api/news/${feed.id}`, { signal: AbortSignal.timeout(6000) });
        if (!response.ok) throw new Error('Feed unavailable');
        return { items: parseNewsFeed(await response.arrayBuffer(), feed), unavailable: [] };
      } catch {
        return { items: [], unavailable: [feed.source] };
      }
    }));
    const unique = new Map(results.flatMap(({ items }) => items.map((item) => [item.id, item] as const)));
    return { items: [...unique.values()], unavailable: results.flatMap((result) => result.unavailable) };
  }
}
