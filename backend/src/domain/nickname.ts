// Nickname 値オブジェクト。空でない 1〜20 グラフェムの文字列を表す。
// Constitution I (Clean Architecture): Workers / Hono / D1 への依存を持たない純関数のみ。
// Clarifications Q1 に従い拡張グラフェムクラスタで文字数を判定する (Intl.Segmenter)。

import { graphemeLength } from './grapheme';

const MAX_LENGTH = 20;

export type NicknameParseResult =
  | { ok: true; value: string }
  | { ok: false; code: 'VALIDATION_ERROR'; message: string };

export function parseNickname(input: unknown): NicknameParseResult {
  if (typeof input !== 'string') {
    return { ok: false, code: 'VALIDATION_ERROR', message: 'nickname must be a string' };
  }
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return { ok: false, code: 'VALIDATION_ERROR', message: 'nickname must not be empty' };
  }
  const length = graphemeLength(trimmed);
  if (length > MAX_LENGTH) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: `nickname must be at most ${MAX_LENGTH} characters (got ${length})`,
    };
  }
  return { ok: true, value: trimmed };
}
