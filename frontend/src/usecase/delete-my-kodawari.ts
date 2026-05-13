// US2: 自分のこだわりを削除。冪等 (対象がなくても 204)。
import type { ApiClient } from '../infrastructure/api-client';
import type { Result } from '../domain/result';
import type { ApiError } from '../domain/api-error';

export interface Deps {
  api: ApiClient;
}

export async function deleteMyKodawari(
  deps: Deps,
): Promise<Result<{ deleted: true }, ApiError>> {
  const res = await deps.api.delete<null>('/api/kodawari/me');
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, value: { deleted: true } };
}
