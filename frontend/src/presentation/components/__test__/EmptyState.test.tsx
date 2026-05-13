import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider } from '../../hooks/auth-context';
import type { GetMe } from '../../hooks/auth-context';
import { EmptyState } from '../EmptyState';

const authed: GetMe = async () => ({ ok: true, value: { user: { id: 'u1', nickname: 'やまだ' } } });
const unauth: GetMe = async () => ({ ok: true, value: null });

describe('EmptyState', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows registration prompt when unauthenticated', async () => {
    render(
      <AuthProvider getMe={unauth}>
        <EmptyState />
      </AuthProvider>,
    );
    await waitFor(() =>
      expect(screen.getByText(/ニックネームを登録すると/)).toBeInTheDocument(),
    );
  });

  it('shows "自分のこだわりを登録する" button when authenticated', async () => {
    render(
      <AuthProvider getMe={authed}>
        <EmptyState />
      </AuthProvider>,
    );
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: '自分のこだわりを登録する' }),
      ).toBeInTheDocument(),
    );
  });
});
