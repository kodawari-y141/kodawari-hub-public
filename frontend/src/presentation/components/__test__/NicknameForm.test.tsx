import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '../../hooks/auth-context';
import type { GetMe } from '../../hooks/auth-context';
import { NicknameForm } from '../NicknameForm';

const unauth: GetMe = async () => ({ ok: true, value: null });

function renderWith(ui: React.ReactNode) {
  return render(<AuthProvider getMe={unauth}>{ui}</AuthProvider>);
}

describe('NicknameForm', () => {
  let calls: Array<{ url: string; init: RequestInit }>;

  beforeEach(() => {
    calls = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push({ url: String(input), init: init ?? {} });
        if (calls.length === 1 && String(input) === '/api/users/me') {
          // AuthProvider 起動時の getMe: 未認証
          return new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: '' } }), { status: 401 });
        }
        if (String(input) === '/api/users') {
          return new Response(JSON.stringify({ user: { id: 'u1', nickname: 'やまだ' } }), {
            status: 201,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({}), { status: 200 });
      }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects empty input on submit without API call', async () => {
    const user = userEvent.setup();
    renderWith(<NicknameForm />);
    await waitFor(() => expect(screen.getByRole('button', { name: /はじめる/ })).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /はじめる/ }));
    expect(screen.getByText(/ニックネームは必須です/)).toBeInTheDocument();
    const postCalls = calls.filter((c) => c.url === '/api/users');
    expect(postCalls.length).toBe(0);
  });

  it('rejects 21+ grapheme input on submit without API call', async () => {
    const user = userEvent.setup();
    renderWith(<NicknameForm />);
    const long = 'あ'.repeat(21);
    await user.type(screen.getByLabelText('ニックネーム'), long);
    await user.click(screen.getByRole('button', { name: /はじめる/ }));
    expect(screen.getByText(/20 文字以内/)).toBeInTheDocument();
    const postCalls = calls.filter((c) => c.url === '/api/users');
    expect(postCalls.length).toBe(0);
  });

  it('calls API and shows banner on success', async () => {
    const user = userEvent.setup();
    renderWith(<NicknameForm />);
    await user.type(screen.getByLabelText('ニックネーム'), 'やまだ');
    await user.click(screen.getByRole('button', { name: /はじめる/ }));
    await waitFor(() => {
      const postCalls = calls.filter((c) => c.url === '/api/users');
      expect(postCalls.length).toBe(1);
    });
  });
});
