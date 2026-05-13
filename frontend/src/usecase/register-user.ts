// US1: ニックネーム登録 + セッション発行。
// FR-004 / FR-006: 送信前に Domain で `parseNickname` を呼び、失敗時は API を叩かない。
// 成功 (201) は値そのまま、4xx/5xx は ApiError 形式で上位に伝播。

import type { ApiClient } from '../infrastructure/api-client';
import type { Result } from '../domain/result';
import type { ApiError } from '../domain/api-error';
import type { User } from '../domain/user';
import { parseNickname } from '../domain/nickname';

export interface Deps {
  api: ApiClient;
}

export async function registerUser(
  deps: Deps,
  input: { nickname: string },
): Promise<Result<{ user: User }, ApiError>> {
  const parsed = parseNickname(input.nickname);
  if (!parsed.ok) {
    return {
      ok: false,
      error: { status: 0, code: parsed.code, message: parsed.message },
    };
  }
  const res = await deps.api.post<{ user: User }>('/api/users', { nickname: parsed.value });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, value: res.value };
}
