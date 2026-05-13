// Repository interface。Constitution I の依存方向 (外→内) を成立させるため Domain に置く。
// 実装は infrastructure/ 配下 (D1 リポジトリ・in-memory リポジトリ)。
// signature は specs/002-backend-api/data-model.md の §「リポジトリ interface」を踏襲。

import type { Kodawari } from './kodawari';

export interface UserRepository {
  create(input: { nickname: string }): Promise<{
    id: string;
    sessionToken: string;
    createdAt: string;
  }>;
  findBySessionToken(token: string): Promise<{ id: string; nickname: string } | null>;
}

// `listRandom` の返却型。`GET /api/kodawari` で外向きに公開する 4 フィールドのみを束ね、
// FR-010 (userId / sessionToken / createdAt 等を返さない) を型レベルで担保する。
export interface KodawariListItem {
  readonly id: string;
  readonly nickname: string;
  readonly frontText: string;
  readonly backText: string;
}

// 004-design-brushup US2 (research R3 / data-model.md §2):
// 公開一覧はオフセット + リミット方式のページネーションへ移行し、
// 並び順は created_at DESC, id DESC の決定的順序とする (research R1)。
// 旧 listRandom は廃止。

export interface KodawariListPage {
  readonly items: ReadonlyArray<KodawariListItem>;
  readonly total: number;
}

export interface KodawariRepository {
  findByUserId(userId: string): Promise<Kodawari | null>;
  upsert(input: {
    userId: string;
    frontText: string;
    backText: string;
  }): Promise<Kodawari>;
  deleteByUserId(userId: string): Promise<{ deleted: boolean }>;
  list(input: { offset: number; limit: number }): Promise<KodawariListPage>;
}
