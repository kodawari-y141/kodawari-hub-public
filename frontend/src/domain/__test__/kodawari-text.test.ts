import { describe, it, expect } from 'vitest';
import { parseKodawariText } from '../kodawari-text';

// FR-005 / FR-006: backend `backend/src/domain/kodawari-text.ts` と同一仕様。
describe('parseKodawariText', () => {
  it('accepts a typical text', () => {
    const r = parseKodawariText('コーヒーは深煎り');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toBe('コーヒーは深煎り');
  });

  it('rejects empty string', () => {
    const r = parseKodawariText('');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('VALIDATION_ERROR');
  });

  it('rejects whitespace-only string', () => {
    const r = parseKodawariText('   \n  ');
    expect(r.ok).toBe(false);
  });

  it('rejects non-string input', () => {
    expect(parseKodawariText(0 as unknown).ok).toBe(false);
    expect(parseKodawariText({} as unknown).ok).toBe(false);
  });

  it('preserves newlines inside the text', () => {
    const r = parseKodawariText('1 行目\n2 行目');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toBe('1 行目\n2 行目');
  });

  it('accepts exactly 100 graphemes', () => {
    const s = 'あ'.repeat(100);
    const r = parseKodawariText(s);
    expect(r.ok).toBe(true);
  });

  it('rejects 101 graphemes', () => {
    const s = 'あ'.repeat(101);
    const r = parseKodawariText(s);
    expect(r.ok).toBe(false);
  });
});
