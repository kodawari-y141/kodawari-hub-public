import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider } from '../../hooks/auth-context';
import type { GetMe } from '../../hooks/auth-context';
import { TopBar } from '../TopBar';

const authed: GetMe = async () => ({ ok: true, value: { user: { id: 'u1', nickname: 'やまだ' } } });
const unauth: GetMe = async () => ({ ok: true, value: null });

describe('TopBar', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hides "自分のこだわり" link when unauthenticated', async () => {
    render(
      <AuthProvider getMe={unauth}>
        <TopBar />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByRole('button', { name: 'トップへ' })).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: '自分のこだわり' })).toBeNull();
  });

  it('shows "自分のこだわり" link when authenticated', async () => {
    render(
      <AuthProvider getMe={authed}>
        <TopBar />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByRole('button', { name: '自分のこだわり' })).toBeInTheDocument());
  });

  // 004-design-brushup US4 (FR-015): 新ワードマーク「Kodawari · Hub」（· をブランド色で強調）
  it('renders the new wordmark with brand-color middle dot (FR-015)', async () => {
    render(
      <AuthProvider getMe={unauth}>
        <TopBar />
      </AuthProvider>,
    );
    const home = await screen.findByRole('button', { name: 'トップへ' });
    // テキスト構造として Kodawari · Hub が含まれる
    expect(home.textContent ?? '').toContain('Kodawari');
    expect(home.textContent ?? '').toContain('Hub');
    expect(home.textContent ?? '').toContain('·');
    // 中点の span にブランド色クラス
    const dot = home.querySelector('[data-testid="brand-dot"]');
    expect(dot).not.toBeNull();
    expect(dot?.className ?? '').toMatch(/text-primary/);
  });
});
