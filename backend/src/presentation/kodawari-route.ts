// /api/kodawari/me 系 (Phase 4 / US2)。
// /api/kodawari (Phase 5 / US3) は別途追加する。
// バリデーションは Presentation で Zod、Domain で parseKodawariText の二段構え。

import { Hono } from 'hono';
import { z } from 'zod';
import type { KodawariRepository, UserRepository } from '../domain/repositories';
import { deleteMyKodawari } from '../usecase/delete-my-kodawari';
import { getMyKodawari } from '../usecase/get-my-kodawari';
import { listKodawari } from '../usecase/list-kodawari';
import { upsertMyKodawari } from '../usecase/upsert-my-kodawari';
import { getSessionToken } from './session';

const PutBody = z
  .object({
    frontText: z.string(),
    backText: z.string(),
  })
  .strict();

export function kodawariRoute(deps: {
  userRepo: UserRepository;
  kodawariRepo: KodawariRepository;
}): Hono {
  const route = new Hono();

  // GET /api/kodawari — 認証不要。
  // 004-design-brushup US2: offset / limit クエリでオフセット型ページネーション、レスポンスに total を含める。
  route.get('/kodawari', async (c) => {
    const limitRaw = c.req.query('limit');
    const offsetRaw = c.req.query('offset');
    // 未指定なら undefined をそのまま Use Case へ (offset=0 / limit=50 が既定)。
    // 指定があれば数値変換を試み、失敗なら NaN として Use Case が VALIDATION_ERROR を返す。
    const limit: unknown = limitRaw === undefined ? undefined : Number(limitRaw);
    const offset: unknown = offsetRaw === undefined ? undefined : Number(offsetRaw);
    const result = await listKodawari(
      { kodawariRepo: deps.kodawariRepo },
      { offset, limit },
    );
    if (!result.ok) {
      return c.json({ error: { code: result.code, message: result.message } }, 400);
    }
    return c.json({ items: result.items, total: result.total });
  });

  route.get('/kodawari/me', async (c) => {
    const result = await getMyKodawari(deps, { sessionToken: getSessionToken(c) });
    if (!result.ok) {
      return c.json({ error: { code: result.code, message: result.message } }, 401);
    }
    // SC-004 / FR-010: userId / createdAt / updatedAt を返さない。
    const k = result.kodawari;
    return c.json({
      kodawari: k === null ? null : { id: k.id, frontText: k.frontText, backText: k.backText },
    });
  });

  route.put('/kodawari/me', async (c) => {
    // 1. JSON パース
    let raw: unknown;
    try {
      raw = await c.req.json();
    } catch {
      return c.json(
        { error: { code: 'VALIDATION_ERROR', message: 'リクエストボディが JSON ではありません' } },
        400,
      );
    }
    // 2. 形 (Zod)
    const parsed = PutBody.safeParse(raw);
    if (!parsed.success) {
      const first = parsed.error.errors[0];
      return c.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: first?.message ?? 'リクエストボディが不正です',
          },
        },
        400,
      );
    }
    // 3. Use Case
    const result = await upsertMyKodawari(deps, {
      sessionToken: getSessionToken(c),
      frontText: parsed.data.frontText,
      backText: parsed.data.backText,
    });
    if (!result.ok) {
      if (result.code === 'UNAUTHORIZED') {
        return c.json({ error: { code: result.code, message: result.message } }, 401);
      }
      return c.json({ error: { code: result.code, message: result.message } }, 400);
    }
    const status = result.created ? 201 : 200;
    const k = result.kodawari;
    return c.json(
      { kodawari: { id: k.id, frontText: k.frontText, backText: k.backText } },
      status,
    );
  });

  route.delete('/kodawari/me', async (c) => {
    const result = await deleteMyKodawari(deps, { sessionToken: getSessionToken(c) });
    if (!result.ok) {
      return c.json({ error: { code: result.code, message: result.message } }, 401);
    }
    return c.body(null, 204);
  });

  return route;
}
