import { describe, it, expect } from 'vitest';
import { parseNickname } from '../nickname';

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
    const r = parseNickname(123 as unknown);
    expect(r.ok).toBe(false);
    const r2 = parseNickname(null);
    expect(r2.ok).toBe(false);
    const r3 = parseNickname(undefined);
    expect(r3.ok).toBe(false);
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
