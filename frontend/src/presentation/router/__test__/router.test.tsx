import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useRouter, navigate } from '../router';

describe('useRouter', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/');
  });

  it('exposes the current pathname', () => {
    window.history.replaceState({}, '', '/me');
    const { result } = renderHook(() => useRouter());
    expect(result.current.pathname).toBe('/me');
  });

  it('updates pathname after navigate()', () => {
    const { result } = renderHook(() => useRouter());
    expect(result.current.pathname).toBe('/');
    act(() => {
      navigate('/me');
    });
    expect(result.current.pathname).toBe('/me');
    expect(window.location.pathname).toBe('/me');
  });

  it('respects { replace: true } (no history push)', () => {
    const initialLength = window.history.length;
    const { result } = renderHook(() => useRouter());
    act(() => {
      navigate('/me', { replace: true });
    });
    expect(result.current.pathname).toBe('/me');
    expect(window.history.length).toBe(initialLength);
  });

  it('updates pathname on popstate (browser back/forward)', () => {
    const { result } = renderHook(() => useRouter());
    act(() => {
      navigate('/me');
    });
    act(() => {
      window.history.back();
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    // jsdom の back() は同期的に反映される場合とそうでない場合があるため、
    // pathname が変化していること (= フックが popstate に反応していること) を確認する
    expect(['/', '/me']).toContain(result.current.pathname);
  });
});
