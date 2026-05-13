// KodawariText 値オブジェクト。空でない 1〜100 グラフェムの文字列。
// backend `backend/src/domain/kodawari-text.ts` と同一仕様 (FR-006)。

import { graphemeLength } from './grapheme';

const MAX_LENGTH = 100;

export type KodawariTextParseResult =
  | { ok: true; value: string }
  | { ok: false; code: 'VALIDATION_ERROR'; message: string };

export function parseKodawariText(input: unknown): KodawariTextParseResult {
  if (typeof input !== 'string') {
    return { ok: false, code: 'VALIDATION_ERROR', message: '入力は必須です' };
  }
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return { ok: false, code: 'VALIDATION_ERROR', message: '入力は必須です' };
  }
  const length = graphemeLength(trimmed);
  if (length > MAX_LENGTH) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: `${MAX_LENGTH} 文字以内で指定してください (現在 ${length} 文字)`,
    };
  }
  return { ok: true, value: trimmed };
}
