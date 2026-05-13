import { describe, it, expect } from 'vitest';
import { parseNickname } from '../nickname';

// FR-004 / FR-006: backend `backend/src/domain/nickname.ts` と同一仕様を担保する。
describe('parseNickname', () => {
  it('accepts a typical nickname', () => {
    const r = parseNickname('やまだ');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toBe('やまだ');
  });

  it('rejects empty string', () => {
    const r = parseNickname('');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('VALIDATION_ERROR');
  });

  it('rejects whitespace-only string', () => {
    const r = parseNickname('   ');
    expect(r.ok).toBe(false);
  });

  it('rejects non-string input', () => {
    expect(parseNickname(123 as unknown).ok).toBe(false);
    expect(parseNickname(null).ok).toBe(false);
    expect(parseNickname(undefined).ok).toBe(false);
  });

  it('accepts trimmed leading/trailing whitespace and stores trimmed value', () => {
    const r = parseNickname('  ねこ  ');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toBe('ねこ');
  });

  it('accepts exactly 20 graphemes', () => {
    const s = 'あ'.repeat(20);
    const r = parseNickname(s);
    expect(r.ok).toBe(true);
  });

  it('accepts 20 emoji (grapheme-counted)', () => {
    const s = '🐱'.repeat(20);
    const r = parseNickname(s);
    expect(r.ok).toBe(true);
  });

  it('rejects 21 graphemes', () => {
    const s = 'あ'.repeat(21);
    const r = parseNickname(s);
    expect(r.ok).toBe(false);
  });
});
