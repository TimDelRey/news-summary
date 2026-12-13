import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Connect, ViteDevServer } from 'vite';
import { rankNews, type NewsItem } from '../domain/news';
import { applyRecommendations, parseRecommendationPicks, recommendationRequest } from '../domain/recommendations';
import { loadRecommendations } from '../state/recommendationSource';
import { geminiRecommendations } from './geminiRecommendations';

const items: NewsItem[] = [
  { id: 'science', title: 'Новые измерения телескопа', tags: ['наука'], source: 'Пример', publishedAt: '2026-12-13', url: 'https://example.com/1' },
  { id: 'sports', title: 'Результаты чемпионата', tags: ['спорт'], source: 'Пример', publishedAt: '2026-12-12', url: 'https://example.com/2' },
  { id: 'economy', title: 'Данные по рынку', tags: ['экономика'], source: 'Пример', publishedAt: '2026-12-11', url: 'https://example.com/3' },
];
const localOrder = rankNews(items, { interests: ['спорт'], hiddenIds: [], onlyMine: false });
const request = recommendationRequest(localOrder, ['спорт'], {})!;
const picks = [{ index: 1, reason: 'Свежая публикация из другой темы.' }];

function endpoint(key: string) {
  let serve: Connect.NextHandleFunction | undefined;
  const plugin = geminiRecommendations(key);
  const hook = plugin.configureServer;
  if (typeof hook !== 'function') throw new Error('Missing middleware');
  hook({
    middlewares: { use(middleware: Connect.NextHandleFunction) { serve = middleware; } },
  } as unknown as ViteDevServer);
  return new Promise<{ status: number; body: string }>((resolve, reject) => {
    const incoming = {
      url: '/api/recommendations', method: 'POST', headers: { 'content-type': 'application/json' },
      async *[Symbol.asyncIterator]() { yield new TextEncoder().encode(JSON.stringify(request)); },
    };
    const response = {
      statusCode: 200, setHeader() {},
      end(body = '') { resolve({ status: this.statusCode, body }); },
    };
    serve!(incoming as unknown as Parameters<Connect.NextHandleFunction>[0],
      response as unknown as Parameters<Connect.NextHandleFunction>[1], reject);
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('Gemini recommendations and local fallback', () => {
  it('moves suggested news to the top without dropping other publications', () => {
    expect(localOrder.map(({ item }) => item.id)).toEqual(['sports', 'science', 'economy']);
    const ranked = applyRecommendations(localOrder, picks);
    expect(ranked.map(({ item }) => item.id)).toEqual(['science', 'sports', 'economy']);
    expect(ranked[0]?.recommendationReason).toBe(picks[0]?.reason);
  });

  it('uses the exact local ranking on missing or invalid recommendations', () => {
    for (const result of [undefined, [], [picks[0], picks[0]], [{ index: 999, reason: 'Неизвестная публикация' }]]) {
      expect(applyRecommendations(localOrder, parseRecommendationPicks(result, request.candidates.length))).toBe(localOrder);
    }
  });

  it('sends the key only to Gemini and only returns validated picks to the client', async () => {
    const upstream = vi.fn(async (_url: string, init: RequestInit) => {
      expect(init.headers).toMatchObject({ 'x-goog-api-key': 'server-only-key' });
      const payload = JSON.parse(String(init.body));
      expect(payload.contents[0].parts[0].text).toContain('наука');
      expect(payload.contents[0].parts[0].text).not.toContain('example.com');
      return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(picks) }] } }] });
    });
    vi.stubGlobal('fetch', upstream);
    const response = await endpoint('server-only-key');
    expect(upstream.mock.calls[0]?.[0]).toContain('https://generativelanguage.googleapis.com/');
    expect(response).toEqual({ status: 200, body: JSON.stringify(picks) });
  });

  it('falls back on missing credentials, provider rate limit, or non-JSON response', async () => {
    const upstream = vi.fn(async () => new Response(null, { status: 429 }));
    vi.stubGlobal('fetch', upstream);
    expect(await endpoint('')).toEqual({ status: 204, body: '' });
    expect(upstream).not.toHaveBeenCalled();
    const failing = await endpoint('test-key');
    expect(failing).toEqual({ status: 503, body: '' });
    vi.stubGlobal('fetch', async () => new Response(failing.body, { status: failing.status }));
    expect(await loadRecommendations(request, AbortSignal.timeout(2000))).toBeUndefined();
    vi.stubGlobal('fetch', async () => new Response('invalid'));
    expect(await loadRecommendations(request, AbortSignal.timeout(2000))).toBeUndefined();
  });
});
