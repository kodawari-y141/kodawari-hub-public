import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '../../hooks/auth-context';
import type { GetMe } from '../../hooks/auth-context';
import { WelcomeBox } from '../WelcomeBox';

const authed: GetMe = async () => ({ ok: true, value: { user: { id: 'u1', nickname: 'やまだ' } } });

describe('WelcomeBox', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState({}, '', '/');
  });

  it('renders nickname', async () => {
    render(
      <AuthProvider getMe={authed}>
        <WelcomeBox />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByText('やまだ')).toBeInTheDocument());
  });

  it('navigates to /me on button click', async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider getMe={authed}>
        <WelcomeBox />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByRole('button', { name: /自分のこだわり/ })).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /自分のこだわり/ }));
    expect(window.location.pathname).toBe('/me');
  });
});
