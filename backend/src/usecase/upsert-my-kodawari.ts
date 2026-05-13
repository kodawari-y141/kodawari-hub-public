// PUT /api/kodawari/me — 自分のこだわりを upsert。新規 201 / 上書き 200 を分けるため
// 「現在の存在有無」を Use Case 側で先に確認して `created` フラグを返す。
// race condition (同一ユーザーの同時 PUT) は v1 仕様外 (LWW)。

import type { Kodawari } from '../domain/kodawari';
import { parseKodawariText } from '../domain/kodawari-text';
import type { KodawariRepository, UserRepository } from '../domain/repositories';

export interface UpsertMyKodawariDeps {
  readonly userRepo: UserRepository;
  readonly kodawariRepo: KodawariRepository;
}

export interface UpsertMyKodawariInput {
  readonly sessionToken: string | undefined;
  readonly frontText: unknown;
  readonly backText: unknown;
}

export type UpsertMyKodawariResult =
  | { ok: true; created: boolean; kodawari: Kodawari }
  | { ok: false; code: 'UNAUTHORIZED' | 'VALIDATION_ERROR'; message: string };

export async function upsertMyKodawari(
  deps: UpsertMyKodawariDeps,
  input: UpsertMyKodawariInput,
): Promise<UpsertMyKodawariResult> {
  // 1. 認証
  if (!input.sessionToken) {
    return { ok: false, code: 'UNAUTHORIZED', message: 'セッションが有効ではありません' };
  }
  const user = await deps.userRepo.findBySessionToken(input.sessionToken);
  if (!user) {
    return { ok: false, code: 'UNAUTHORIZED', message: 'セッションが有効ではありません' };
  }

  // 2. バリデーション (Domain) — どちらか失敗で即 400 とし、永続化を呼ばない (SC-005)
  const front = parseKodawariText(input.frontText);
  if (!front.ok) {
    return { ok: false, code: 'VALIDATION_ERROR', message: `frontText: ${front.message}` };
  }
  const back = parseKodawariText(input.backText);
  if (!back.ok) {
    return { ok: false, code: 'VALIDATION_ERROR', message: `backText: ${back.message}` };
  }

  // 3. created/updated を決定するため存在確認 → upsert
  const existing = await deps.kodawariRepo.findByUserId(user.id);
  const kodawari = await deps.kodawariRepo.upsert({
    userId: user.id,
    frontText: front.value,
    backText: back.value,
  });
  return { ok: true, created: existing === null, kodawari };
}
