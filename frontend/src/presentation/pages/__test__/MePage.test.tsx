import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider } from '../../hooks/auth-context';
import type { GetMe } from '../../hooks/auth-context';
import { MePage } from '../MePage';

const authed: GetMe = async () => ({ ok: true, value: { user: { id: 'u1', nickname: 'やまだ' } } });
const unauth: GetMe = async () => ({ ok: true, value: null });

function setupFetch(response: Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/users/me') {
        // AuthProvider 起動時 (authed = 200 / unauth = 401)
        return new Response(JSON.stringify({ user: { id: 'u1', nickname: 'やまだ' } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return response;
    }),
  );
}

describe('MePage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState({}, '', '/me');
  });

  it('redirects to / when unauthenticated', async () => {
    setupFetch(new Response('{}', { status: 200 }));
    render(
      <AuthProvider getMe={unauth}>
        <MePage />
      </AuthProvider>,
    );
    await waitFor(() => expect(window.location.pathname).toBe('/'));
  });

  it('renders empty form when kodawari is null', async () => {
    setupFetch(
      new Response(JSON.stringify({ kodawari: null }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    render(
      <AuthProvider getMe={authed}>
        <MePage />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByLabelText(/表のこだわり/)).toBeInTheDocument());
    // 未登録モードでは削除ボタンは出さない
    expect(screen.queryByRole('button', { name: /削除/ })).toBeNull();
  });

  it('renders edit form with initial values when kodawari exists', async () => {
    setupFetch(
      new Response(
        JSON.stringify({ kodawari: { id: 'k1', frontText: 'コーヒー', backText: '深煎り' } }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    render(
      <AuthProvider getMe={authed}>
        <MePage />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByDisplayValue('コーヒー')).toBeInTheDocument());
    expect(screen.getByDisplayValue('深煎り')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /削除/ })).toBeInTheDocument();
  });
});
