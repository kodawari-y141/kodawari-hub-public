// GET /api/kodawari — 認証不要。
// 004-design-brushup US2 拡張 (research R1, R4 / data-model.md §3):
//   - offset を追加（未指定→0、非負整数）
//   - レスポンスに total を含める
//   - 並び順は created_at DESC, id DESC の決定的順序（Repository 側で担保）

import type { KodawariListItem, KodawariRepository } from '../domain/repositories';

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 50;

export interface ListKodawariDeps {
  readonly kodawariRepo: KodawariRepository;
}

export interface ListKodawariInput {
  readonly offset: unknown;
  readonly limit: unknown;
}

export type ListKodawariResult =
  | {
      ok: true;
      items: ReadonlyArray<KodawariListItem>;
      total: number;
    }
  | { ok: false; code: 'VALIDATION_ERROR'; message: string };

export async function listKodawari(
  deps: ListKodawariDeps,
  input: ListKodawariInput,
): Promise<ListKodawariResult> {
  // limit 検証（既存ロジック踏襲）
  let limit = DEFAULT_LIMIT;
  if (input.limit !== undefined) {
    if (typeof input.limit !== 'number' || !Number.isFinite(input.limit) || input.limit < 1) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: 'limit must be a positive number',
      };
    }
    limit = Math.min(MAX_LIMIT, Math.floor(input.limit));
  }

  // offset 検証（新規。limit と対称な形）
  let offset = 0;
  if (input.offset !== undefined) {
    if (typeof input.offset !== 'number' || !Number.isFinite(input.offset) || input.offset < 0) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: 'offset must be a non-negative integer',
      };
    }
    offset = Math.floor(input.offset);
  }

  const { items, total } = await deps.kodawariRepo.list({ offset, limit });
  return { ok: true, items, total };
}
