// GET /api/users/me を呼び、401 は「正常な未認証 (`null`)」として返す。
// AuthProvider が起動時 / refresh 時に使う唯一の認証判定経路 (FR-001)。

import type { ApiClient } from '../infrastructure/api-client';
import type { Result } from '../domain/result';
import type { ApiError } from '../domain/api-error';
import type { User } from '../domain/user';

export interface Deps {
  api: ApiClient;
}

export async function getMe(
  deps: Deps,
): Promise<Result<{ user: User } | null, ApiError>> {
  const res = await deps.api.get<{ user: User }>('/api/users/me');
  if (res.ok) {
    return { ok: true, value: res.value };
  }
  if (res.error.status === 401) {
    // 未認証は正常フロー
    return { ok: true, value: null };
  }
  return { ok: false, error: res.error };
}
