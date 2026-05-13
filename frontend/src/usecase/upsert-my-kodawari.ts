// US2: 自分のこだわりを upsert する。
// FR-005 / FR-006: 送信前に Domain の `parseKodawariText` を frontText / backText 双方で実行。
// レスポンスステータス 201 で created: true、200 で created: false (Spec FR-008)。

import type { ApiClient } from '../infrastructure/api-client';
import type { Result } from '../domain/result';
import type { ApiError } from '../domain/api-error';
import type { MyKodawari } from '../domain/kodawari';
import { parseKodawariText } from '../domain/kodawari-text';

export interface Deps {
  api: ApiClient;
}

export async function upsertMyKodawari(
  deps: Deps,
  input: { frontText: string; backText: string },
): Promise<Result<{ kodawari: MyKodawari; created: boolean }, ApiError>> {
  const f = parseKodawariText(input.frontText);
  if (!f.ok) {
    return { ok: false, error: { status: 0, code: f.code, message: `表のこだわり: ${f.message}` } };
  }
  const b = parseKodawariText(input.backText);
  if (!b.ok) {
    return { ok: false, error: { status: 0, code: b.code, message: `裏のこだわり: ${b.message}` } };
  }
  const res = await deps.api.put<{ kodawari: MyKodawari }>('/api/kodawari/me', {
    frontText: f.value,
    backText: b.value,
  });
  if (!res.ok) return { ok: false, error: res.error };
  return {
    ok: true,
    value: { kodawari: res.value.kodawari, created: res.status === 201 },
  };
}
