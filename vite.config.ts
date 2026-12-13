import { loadEnv, type Connect, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { NEWS_FEEDS } from './src/content/newsFeeds';
import { geminiRecommendations } from './src/server/geminiRecommendations';

function newsFeeds(): Plugin {
  const routes = new Map(NEWS_FEEDS.map((feed) => [`/api/news/${feed.id}` as string, feed.url]));
  const cache = new Map<string, { bytes: Uint8Array; expires: number }>();
  const pending = new Map<string, Promise<Uint8Array>>();

  async function fetchFeed(url: string): Promise<Uint8Array> {
    const cached = cache.get(url);
    if (cached && cached.expires > Date.now()) return cached.bytes;
    const ongoing = pending.get(url);
    if (ongoing) return ongoing;
    const request = (async () => {
      const response = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (!response.ok) throw new Error(`RSS returned ${response.status}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      cache.set(url, { bytes, expires: Date.now() + 180_000 });
      return bytes;
    })();
    pending.set(url, request);
    try {
      return await request;
    } finally {
      pending.delete(url);
    }
  }

  const serve: Connect.NextHandleFunction = (incoming, res, next) => {
    const req = incoming as typeof incoming & { url?: string; method?: string };
    const url = routes.get(req.url ?? '');
    if (req.method !== 'GET' || !url) return next();
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', 'application/octet-stream');
    void fetchFeed(url).then(
      (bytes) => res.end(bytes),
      () => { res.statusCode = 502; res.end(); },
    );
  };

  return {
    name: 'public-news-feeds',
    configureServer(server) { server.middlewares.use(serve); },
    configurePreviewServer(server) { server.middlewares.use(serve); },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', ['GEMINI_', 'VITE_NEWS_API_KEY']);
  const geminiKey = env.GEMINI_API_KEY?.trim() || env.VITE_NEWS_API_KEY?.trim() || '';
  return {
    envPrefix: 'RITM_PUBLIC_',
    plugins: [newsFeeds(), geminiRecommendations(geminiKey, env.GEMINI_MODEL?.trim())],
    test: { environment: 'node', include: ['src/**/*.test.ts'], css: { include: [/\.css(\?raw)?$/] } },
  };
});
