// DELETE /api/kodawari/me — 認証必須。対象が無くても成功扱い (FR-008 冪等性)。

import type { KodawariRepository, UserRepository } from '../domain/repositories';

export interface DeleteMyKodawariDeps {
  readonly userRepo: UserRepository;
  readonly kodawariRepo: KodawariRepository;
}

export interface DeleteMyKodawariInput {
  readonly sessionToken: string | undefined;
}

export type DeleteMyKodawariResult =
  | { ok: true }
  | { ok: false; code: 'UNAUTHORIZED'; message: string };

export async function deleteMyKodawari(
  deps: DeleteMyKodawariDeps,
  input: DeleteMyKodawariInput,
): Promise<DeleteMyKodawariResult> {
  if (!input.sessionToken) {
    return { ok: false, code: 'UNAUTHORIZED', message: 'セッションが有効ではありません' };
  }
  const user = await deps.userRepo.findBySessionToken(input.sessionToken);
  if (!user) {
    return { ok: false, code: 'UNAUTHORIZED', message: 'セッションが有効ではありません' };
  }
  await deps.kodawariRepo.deleteByUserId(user.id);
  return { ok: true };
}
