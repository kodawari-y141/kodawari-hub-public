// POST /api/users — ニックネーム登録 + セッション発行。
// Clarifications Q2 (既存セッション保有時は 409) と Q1 (grapheme バリデーション) を満たす。

import { parseNickname } from '../domain/nickname';
import type { UserRepository } from '../domain/repositories';

export interface RegisterUserDeps {
  readonly userRepo: UserRepository;
}

export interface RegisterUserInput {
  readonly nickname: unknown;
  readonly existingSessionToken: string | undefined;
}

export type RegisterUserResult =
  | { ok: true; user: { id: string; nickname: string }; sessionToken: string }
  | { ok: false; code: 'VALIDATION_ERROR' | 'SESSION_ALREADY_EXISTS'; message: string };

export async function registerUser(
  deps: RegisterUserDeps,
  input: RegisterUserInput,
): Promise<RegisterUserResult> {
  // 1. 有効セッションを既に持っているなら即 409 (Clarifications Q2)。
  //    Cookie が来たが対応 User がいない "stale token" の場合は通常作成として続行する。
  if (input.existingSessionToken) {
    const existing = await deps.userRepo.findBySessionToken(input.existingSessionToken);
    if (existing) {
      return {
        ok: false,
        code: 'SESSION_ALREADY_EXISTS',
        message:
          '既にセッションを保有しています。先にクライアントで Cookie を削除してください',
      };
    }
  }

  // 2. ニックネームのバリデーション (FR-002 / Q1: grapheme クラスタで 1〜20)。
  const parsed = parseNickname(input.nickname);
  if (!parsed.ok) {
    return { ok: false, code: 'VALIDATION_ERROR', message: parsed.message };
  }

  // 3. 永続化。
  const created = await deps.userRepo.create({ nickname: parsed.value });
  return {
    ok: true,
    user: { id: created.id, nickname: parsed.value },
    sessionToken: created.sessionToken,
  };
}
