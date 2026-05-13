// 004-design-brushup US2: ?offset, ?limit, total 対応 (data-model.md §5)
import type { ApiClient } from '../infrastructure/api-client';
import type { Result } from '../domain/result';
import type { ApiError } from '../domain/api-error';
import type { KodawariCard } from '../domain/kodawari';

export interface Deps {
  api: ApiClient;
}

export interface ListKodawariParams {
  readonly offset?: number;
  readonly limit?: number;
}

export async function listKodawari(
  deps: Deps,
  params?: ListKodawariParams,
): Promise<Result<{ items: KodawariCard[]; total: number }, ApiError>> {
  const qs: string[] = [];
  if (params?.offset !== undefined) qs.push(`offset=${params.offset}`);
  if (params?.limit !== undefined) qs.push(`limit=${params.limit}`);
  const path = qs.length > 0 ? `/api/kodawari?${qs.join('&')}` : '/api/kodawari';
  const res = await deps.api.get<{ items: KodawariCard[]; total: number }>(path);
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, value: res.value };
}
