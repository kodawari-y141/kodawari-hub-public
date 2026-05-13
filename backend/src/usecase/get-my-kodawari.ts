// GET /api/kodawari/me — 認証必須。未登録は `kodawari: null` として正常応答 (Clarifications Q3)。

import type { Kodawari } from '../domain/kodawari';
import type { KodawariRepository, UserRepository } from '../domain/repositories';

export interface GetMyKodawariDeps {
  readonly userRepo: UserRepository;
  readonly kodawariRepo: KodawariRepository;
}

export interface GetMyKodawariInput {
  readonly sessionToken: string | undefined;
}

export type GetMyKodawariResult =
  | { ok: true; kodawari: Kodawari | null }
  | { ok: false; code: 'UNAUTHORIZED'; message: string };

export async function getMyKodawari(
  deps: GetMyKodawariDeps,
  input: GetMyKodawariInput,
): Promise<GetMyKodawariResult> {
  if (!input.sessionToken) {
    return { ok: false, code: 'UNAUTHORIZED', message: 'セッションが有効ではありません' };
  }
  const user = await deps.userRepo.findBySessionToken(input.sessionToken);
  if (!user) {
    return { ok: false, code: 'UNAUTHORIZED', message: 'セッションが有効ではありません' };
  }
  const kodawari = await deps.kodawariRepo.findByUserId(user.id);
  return { ok: true, kodawari };
}
