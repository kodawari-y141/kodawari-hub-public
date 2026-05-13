import { describe, it, expect } from 'vitest';
import { graphemeLength } from '../grapheme';

// FR-006: backend `backend/src/domain/grapheme.ts` と同一の挙動を担保する。
// テストケースも backend 側と同じ 6 件を複製している。
describe('graphemeLength', () => {
  it('returns 0 for empty string', () => {
    expect(graphemeLength('')).toBe(0);
  });

  it('counts ASCII characters one by one', () => {
    expect(graphemeLength('abc')).toBe(3);
  });

  it('counts Japanese characters as 1 grapheme each', () => {
    expect(graphemeLength('こだわり')).toBe(4);
  });

  it('counts a NFD composed character as 1 grapheme', () => {
    // 'が' (NFD): 'か' (U+304B) + dakuten (U+3099)
    const nfd = 'が';
    expect(graphemeLength(nfd)).toBe(1);
  });

  it('counts a ZWJ family emoji as 1 grapheme', () => {
    // 👨‍👩‍👧‍👦
    expect(graphemeLength('👨‍👩‍👧‍👦')).toBe(1);
  });

  it('counts a regional flag (RIS pair) as 1 grapheme', () => {
    expect(graphemeLength('🇯🇵')).toBe(1);
  });
});
