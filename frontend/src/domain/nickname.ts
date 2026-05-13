// Nickname 値オブジェクト。空でない 1〜20 グラフェムの文字列を表す。
// backend `backend/src/domain/nickname.ts` と同一仕様 (FR-006)。

import { graphemeLength } from './grapheme';

const MAX_LENGTH = 20;

export type NicknameParseResult =
  | { ok: true; value: string }
  | { ok: false; code: 'VALIDATION_ERROR'; message: string };

export function parseNickname(input: unknown): NicknameParseResult {
  if (typeof input !== 'string') {
    return { ok: false, code: 'VALIDATION_ERROR', message: 'ニックネームは必須です' };
  }
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return { ok: false, code: 'VALIDATION_ERROR', message: 'ニックネームは必須です' };
  }
  const length = graphemeLength(trimmed);
  if (length > MAX_LENGTH) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: `ニックネームは ${MAX_LENGTH} 文字以内で指定してください (現在 ${length} 文字)`,
    };
  }
  return { ok: true, value: trimmed };
}
