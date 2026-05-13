import { describe, it, expect } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../auth-context';
import type { GetMe } from '../auth-context';

function Probe() {
  const a = useAuth();
  return (
    <div>
      <span data-testid="status">{a.status}</span>
      <span data-testid="nickname">{a.me?.nickname ?? '-'}</span>
      <span data-testid="banner">{a.banner ? `${a.banner.kind}:${a.banner.message}` : '-'}</span>
      <button type="button" onClick={() => void a.refresh()} data-testid="refresh">refresh</button>
      <button
        type="button"
        onClick={() => a.showBanner({ kind: 'success', message: 'ok' })}
        data-testid="show"
      >
        show
      </button>
      <button type="button" onClick={() => a.dismissBanner()} data-testid="dismiss">dismiss</button>
    </div>
  );
}

describe('AuthProvider', () => {
  it('transitions loading → authenticated on 200', async () => {
    const getMe: GetMe = async () => ({
      ok: true,
      value: { user: { id: 'u1', nickname: 'やまだ' } },
    });
    render(
      <AuthProvider getMe={getMe}>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('authenticated'));
    expect(screen.getByTestId('nickname').textContent).toBe('やまだ');
  });

  it('transitions loading → unauthenticated on 401 (null)', async () => {
    const getMe: GetMe = async () => ({ ok: true, value: null });
    render(
      <AuthProvider getMe={getMe}>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unauthenticated'));
    expect(screen.getByTestId('banner').textContent).toBe('-');
  });

  it('falls back to unauthenticated with banner on 5xx', async () => {
    const getMe: GetMe = async () => ({
      ok: false,
      error: { status: 500, code: 'INTERNAL_ERROR', message: 'サーバが応答しません' },
    });
    render(
      <AuthProvider getMe={getMe}>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unauthenticated'));
    expect(screen.getByTestId('banner').textContent).toBe('error:サーバが応答しません');
  });

  it('refresh() re-calls getMe', async () => {
    const calls: Array<'a' | 'b'> = [];
    const getMe: GetMe = async () => {
      const r = calls.length === 0 ? 'a' : 'b';
      calls.push(r);
      if (r === 'a') return { ok: true, value: null };
      return { ok: true, value: { user: { id: 'u1', nickname: 'やまだ' } } };
    };
    render(
      <AuthProvider getMe={getMe}>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unauthenticated'));
    await act(async () => {
      screen.getByTestId('refresh').click();
    });
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('authenticated'));
    expect(calls.length).toBeGreaterThanOrEqual(2);
  });

  it('showBanner / dismissBanner update banner state', async () => {
    const getMe: GetMe = async () => ({ ok: true, value: null });
    render(
      <AuthProvider getMe={getMe}>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('unauthenticated'));
    act(() => {
      screen.getByTestId('show').click();
    });
    expect(screen.getByTestId('banner').textContent).toBe('success:ok');
    act(() => {
      screen.getByTestId('dismiss').click();
    });
    expect(screen.getByTestId('banner').textContent).toBe('-');
  });
});
