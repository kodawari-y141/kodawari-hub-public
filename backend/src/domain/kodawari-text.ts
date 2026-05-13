// KodawariText 値オブジェクト。空でない 1〜100 グラフェムの文字列を表す (frontText / backText 共通)。
// 改行・絵文字・URL などはバックエンドでは無加工保存する方針 (spec Assumptions)。
// Constitution I に従い Workers / Hono / D1 への依存を持たない。

import { graphemeLength } from './grapheme';

const MAX_LENGTH = 100;

export type KodawariTextParseResult =
  | { ok: true; value: string }
  | { ok: false; code: 'VALIDATION_ERROR'; message: string };

export function parseKodawariText(input: unknown): KodawariTextParseResult {
  if (typeof input !== 'string') {
    return { ok: false, code: 'VALIDATION_ERROR', message: 'text must be a string' };
  }
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return { ok: false, code: 'VALIDATION_ERROR', message: 'text must not be empty' };
  }
  const length = graphemeLength(trimmed);
  if (length > MAX_LENGTH) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: `text must be at most ${MAX_LENGTH} characters (got ${length})`,
    };
  }
  return { ok: true, value: trimmed };
}
