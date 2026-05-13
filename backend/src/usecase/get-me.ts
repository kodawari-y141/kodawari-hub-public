// GET /api/users/me — Cookie のセッショントークンから自分情報を返す。
// 未認証 (Cookie 無 / 対応 User 不在) は UNAUTHORIZED で Presentation に投げる。

import type { UserRepository } from '../domain/repositories';

export interface GetMeDeps {
  readonly userRepo: UserRepository;
}

export interface GetMeInput {
  readonly sessionToken: string | undefined;
}

export type GetMeResult =
  | { ok: true; user: { id: string; nickname: string } }
  | { ok: false; code: 'UNAUTHORIZED'; message: string };

export async function getMe(deps: GetMeDeps, input: GetMeInput): Promise<GetMeResult> {
  if (!input.sessionToken) {
    return { ok: false, code: 'UNAUTHORIZED', message: 'セッションが有効ではありません' };
  }
  const user = await deps.userRepo.findBySessionToken(input.sessionToken);
  if (!user) {
    return { ok: false, code: 'UNAUTHORIZED', message: 'セッションが有効ではありません' };
  }
  return { ok: true, user: { id: user.id, nickname: user.nickname } };
}
