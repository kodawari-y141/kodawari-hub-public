// Workers エントリポイント (Phase 3 以降: ExportedHandler 形式)。
// env は per-request に来るため、`fetch` ハンドラ内で `createApp(d1Deps(env))` を呼ぶ。
//
// 本番 (env.production) では Workers Static Assets binding (ASSETS) を持つ:
//   /api/*  -> Hono アプリ (この Worker)
//   それ以外 -> frontend/dist の静的アセット (not_found は SPA fallback で index.html)
// ローカル (`wrangler dev`) では ASSETS は無く、Vite dev server 側で SPA を配信する。

import { createApp } from './app';
import { d1Deps } from './infrastructure/d1-deps';

interface Env {
  readonly DB: D1Database;
  readonly ASSETS?: Fetcher;
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      return createApp(d1Deps(env)).fetch(req, env, ctx);
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(req);
    }
    return new Response('Not Found', { status: 404 });
  },
};
