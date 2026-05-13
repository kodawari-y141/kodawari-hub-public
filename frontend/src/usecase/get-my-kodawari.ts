// US2: 自分のこだわりを 1 件取得。`{ kodawari: null }` は「未登録」を意味し正常応答。
import type { ApiClient } from '../infrastructure/api-client';
import type { Result } from '../domain/result';
import type { ApiError } from '../domain/api-error';
import type { MyKodawari } from '../domain/kodawari';

export interface Deps {
  api: ApiClient;
}

export async function getMyKodawari(
  deps: Deps,
): Promise<Result<{ kodawari: MyKodawari | null }, ApiError>> {
  const res = await deps.api.get<{ kodawari: MyKodawari | null }>('/api/kodawari/me');
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, value: res.value };
}
