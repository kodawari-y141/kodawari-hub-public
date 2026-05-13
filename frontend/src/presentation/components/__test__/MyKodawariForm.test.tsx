import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '../../hooks/auth-context';
import type { GetMe } from '../../hooks/auth-context';
import { MyKodawariForm } from '../MyKodawariForm';

const authed: GetMe = async () => ({ ok: true, value: { user: { id: 'u1', nickname: 'やまだ' } } });

interface FetchCall {
  method: string;
  url: string;
  body: string | null;
}

function setupFetch(handlers: {
  put?: (body: unknown) => Response;
  del?: () => Response;
}) {
  const calls: FetchCall[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      calls.push({
        method,
        url,
        body: typeof init?.body === 'string' ? init.body : null,
      });
      if (url === '/api/users/me') {
        // AuthProvider 起動時の getMe = authed
        return new Response(JSON.stringify({ user: { id: 'u1', nickname: 'やまだ' } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url === '/api/kodawari/me' && method === 'PUT' && handlers.put) {
        return handlers.put(init?.body);
      }
      if (url === '/api/kodawari/me' && method === 'DELETE' && handlers.del) {
        return handlers.del();
      }
      return new Response('{}', { status: 200 });
    }),
  );
  return calls;
}

describe('MyKodawariForm', () => {
  beforeEach(() => {
    window.confirm = vi.fn(() => true);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows validation error inline when frontText is empty', async () => {
    setupFetch({});
    const user = userEvent.setup();
    render(
      <AuthProvider getMe={authed}>
        <MyKodawariForm initial={null} onSaved={() => {}} onDeleted={() => {}} />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByLabelText(/表のこだわり/)).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /保存/ }));
    expect(screen.getByText(/入力は必須です/)).toBeInTheDocument();
  });

  it('calls PUT and reports created on 201', async () => {
    const calls = setupFetch({
      put: () =>
        new Response(
          JSON.stringify({ kodawari: { id: 'k1', frontText: 'a', backText: 'b' } }),
          { status: 201, headers: { 'content-type': 'application/json' } },
        ),
    });
    const onSaved = vi.fn();
    const user = userEvent.setup();
    render(
      <AuthProvider getMe={authed}>
        <MyKodawariForm initial={null} onSaved={onSaved} onDeleted={() => {}} />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByLabelText(/表のこだわり/)).toBeInTheDocument());
    await user.type(screen.getByLabelText(/表のこだわり/), 'a');
    await user.type(screen.getByLabelText(/裏のこだわり/), 'b');
    await user.click(screen.getByRole('button', { name: /保存/ }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(onSaved).toHaveBeenCalledWith(
      { id: 'k1', frontText: 'a', backText: 'b' },
      true,
    );
    expect(calls.some((c) => c.url === '/api/kodawari/me' && c.method === 'PUT')).toBe(true);
  });

  it('calls DELETE on delete button (with confirm) and triggers onDeleted', async () => {
    setupFetch({ del: () => new Response(null, { status: 204 }) });
    const onDeleted = vi.fn();
    const user = userEvent.setup();
    render(
      <AuthProvider getMe={authed}>
        <MyKodawariForm
          initial={{ id: 'k1', frontText: 'a', backText: 'b' }}
          onSaved={() => {}}
          onDeleted={onDeleted}
        />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByRole('button', { name: /削除/ })).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /削除/ }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(window.confirm).toHaveBeenCalledTimes(1);
  });

  // 004-design-brushup US3 (FR-013): 新意匠でフォーム外殻が GlassPanel (kh-glass*) であること
  it('wraps the form in a Liquid Glass panel (FR-013)', async () => {
    setupFetch({});
    render(
      <AuthProvider getMe={authed}>
        <MyKodawariForm initial={null} onSaved={() => {}} onDeleted={() => {}} />
      </AuthProvider>,
    );
    const form = await screen.findByRole('button', { name: /保存/ });
    // 保存ボタンから祖先方向に kh-glass* クラスを持つ要素があることを確認
    const panel = form.closest('[class*="kh-glass"]');
    expect(panel).not.toBeNull();
  });
});
