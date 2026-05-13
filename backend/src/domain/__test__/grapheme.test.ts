import { describe, it, expect } from 'vitest';
import { graphemeLength } from '../grapheme';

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
    const nfd = 'が';
    expect(graphemeLength(nfd)).toBe(1);
  });

  it('counts a ZWJ family emoji as 1 grapheme', () => {
    // 👨‍👩‍👧‍👦 (man, ZWJ, woman, ZWJ, girl, ZWJ, boy)
    expect(graphemeLength('👨‍👩‍👧‍👦')).toBe(1);
  });

  it('counts a regional flag (RIS pair) as 1 grapheme', () => {
    // 🇯🇵 = U+1F1EF U+1F1F5
    expect(graphemeLength('🇯🇵')).toBe(1);
  });
});
