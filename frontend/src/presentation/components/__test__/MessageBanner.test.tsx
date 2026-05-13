import { describe, it, expect } from 'vitest';
import { useEffect, useRef } from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import { AuthProvider } from '../../hooks/auth-context';
import { MessageBanner } from '../MessageBanner';
import { useAuth } from '../../hooks/auth-context';
import type { GetMe } from '../../hooks/auth-context';

const okGetMe: GetMe = async () => ({ ok: true, value: null });

function Driver({ action }: { action: 'show-success' | 'show-error' | 'none' }) {
  const a = useAuth();
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    if (action === 'show-success') a.showBanner({ kind: 'success', message: '登録しました' });
    if (action === 'show-error') a.showBanner({ kind: 'error', message: 'エラーです' });
  }, [action, a]);
  return null;
}

describe('MessageBanner', () => {
  it('renders nothing when banner is null', () => {
    render(
      <AuthProvider getMe={okGetMe}>
        <Driver action="none" />
        <MessageBanner />
      </AuthProvider>,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('renders role="status" for success', async () => {
    render(
      <AuthProvider getMe={okGetMe}>
        <Driver action="show-success" />
        <MessageBanner />
      </AuthProvider>,
    );
    const el = await screen.findByRole('status');
    expect(el.textContent).toContain('登録しました');
  });

  it('renders role="alert" for error', async () => {
    render(
      <AuthProvider getMe={okGetMe}>
        <Driver action="show-error" />
        <MessageBanner />
      </AuthProvider>,
    );
    const el = await screen.findByRole('alert');
    expect(el.textContent).toContain('エラーです');
  });

  it('dismiss button removes the banner', async () => {
    render(
      <AuthProvider getMe={okGetMe}>
        <Driver action="show-success" />
        <MessageBanner />
      </AuthProvider>,
    );
    const btn = await screen.findByRole('button', { name: 'メッセージを閉じる' });
    act(() => btn.click());
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  });
});
