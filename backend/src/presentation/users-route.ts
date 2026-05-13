// /api/users と /api/users/me。createApp ファクトリから deps を受け取り、Hono ルートを返す。
// バリデーションは「JSON 形式 + nickname フィールド存在」を Zod で、「nickname の中身」を Domain 層
// (parseNickname) で行う。HTTP マッピングは contracts/api-users.md の決定通り。

import { Hono } from 'hono';
import { z } from 'zod';
import type { UserRepository } from '../domain/repositories';
import { getMe } from '../usecase/get-me';
import { registerUser } from '../usecase/register-user';
import { clearSessionCookie, getSessionToken, setSessionCookie } from './session';

const RegisterUserBody = z
  .object({
    nickname: z.string(),
  })
  .strict();

export function usersRoute(deps: { userRepo: UserRepository }): Hono {
  const route = new Hono();

  route.post('/users', async (c) => {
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
    const parsed = RegisterUserBody.safeParse(raw);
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

    // 3. Use Case 呼び出し (Domain の parseNickname もここで動く)
    const result = await registerUser(deps, {
      nickname: parsed.data.nickname,
      existingSessionToken: getSessionToken(c),
    });

    if (!result.ok) {
      if (result.code === 'SESSION_ALREADY_EXISTS') {
        return c.json({ error: { code: result.code, message: result.message } }, 409);
      }
      return c.json({ error: { code: result.code, message: result.message } }, 400);
    }

    setSessionCookie(c, result.sessionToken);
    return c.json({ user: result.user }, 201);
  });

  route.get('/users/me', async (c) => {
    const token = getSessionToken(c);
    const result = await getMe(deps, { sessionToken: token });
    if (!result.ok) {
      // 削除済みユーザーの Cookie をブラウザから片付ける (spec Edge Cases)
      clearSessionCookie(c);
      return c.json({ error: { code: result.code, message: result.message } }, 401);
    }
    return c.json({ user: result.user });
  });

  return route;
}
