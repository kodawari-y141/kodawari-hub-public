import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider } from '../../hooks/auth-context';
import type { GetMe } from '../../hooks/auth-context';
import { TopPage } from '../TopPage';

const authed: GetMe = async () => ({ ok: true, value: { user: { id: 'u1', nickname: 'やまだ' } } });
const unauth: GetMe = async () => ({ ok: true, value: null });

function setupFetch(listResponse: Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/users/me') {
        return new Response('{}', { status: 401 });
      }
      // 004-design-brushup US2 以降、list-kodawari は ?offset=&limit= を付与する。
      if (url.startsWith('/api/kodawari')) {
        return listResponse.clone();
      }
      return new Response('{}', { status: 200 });
    }),
  );
}

describe('TopPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders NicknameForm when unauthenticated', async () => {
    setupFetch(
      new Response(JSON.stringify({ items: [], total: 0 }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    render(
      <AuthProvider getMe={unauth}>
        <TopPage />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByLabelText('ニックネーム')).toBeInTheDocument());
  });

  it('renders WelcomeBox when authenticated', async () => {
    setupFetch(
      new Response(JSON.stringify({ items: [], total: 0 }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    render(
      <AuthProvider getMe={authed}>
        <TopPage />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByText(/ようこそ/)).toBeInTheDocument());
  });

  it('renders cards when listKodawari returns items', async () => {
    setupFetch(
      new Response(
        JSON.stringify({
          items: [{ id: 'k1', nickname: 'a', frontText: 'コーヒー', backText: '深煎り' }],
          total: 1,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    render(
      <AuthProvider getMe={unauth}>
        <TopPage />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getAllByText('コーヒー').length).toBeGreaterThanOrEqual(1));
  });

  it('renders EmptyState when items is empty', async () => {
    setupFetch(
      new Response(JSON.stringify({ items: [], total: 0 }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    render(
      <AuthProvider getMe={unauth}>
        <TopPage />
      </AuthProvider>,
    );
    await waitFor(() =>
      expect(screen.getByText(/まだこだわりが登録されていません/)).toBeInTheDocument(),
    );
  });

  it('shows reload button on 5xx', async () => {
    setupFetch(new Response(JSON.stringify({ error: { code: 'INTERNAL_ERROR' } }), { status: 500 }));
    render(
      <AuthProvider getMe={unauth}>
        <TopPage />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByRole('button', { name: '再読込' })).toBeInTheDocument());
  });

  it('hides sticky pagination footer when total <= pageSize (FR-008c/d)', async () => {
    // total=5 (<= 12) のとき件数インジケータと「もっと見る」を出さない
    setupFetch(
      new Response(
        JSON.stringify({
          items: Array.from({ length: 5 }, (_, i) => ({
            id: `k${i}`,
            nickname: `n${i}`,
            frontText: `front${i}`,
            backText: `back${i}`,
          })),
          total: 5,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    render(
      <AuthProvider getMe={unauth}>
        <TopPage />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getAllByText('front0').length).toBeGreaterThanOrEqual(1));
    expect(screen.queryByTestId('pagination-footer')).toBeNull();
    expect(screen.queryByRole('button', { name: /もっと見る/ })).toBeNull();
  });

  it('shows sticky pagination footer (status + button) when total > pageSize', async () => {
    // 初期表示で 12 件、total=50。「もっと見る」と 1–12件 / 全50件 が出る
    setupFetch(
      new Response(
        JSON.stringify({
          items: Array.from({ length: 12 }, (_, i) => ({
            id: `k${i}`,
            nickname: `n${i}`,
            frontText: `front${i}`,
            backText: `back${i}`,
          })),
          total: 50,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    render(
      <AuthProvider getMe={unauth}>
        <TopPage />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('pagination-footer')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: /もっと見る/ })).toBeInTheDocument();
    const status = screen.getByTestId('pagination-status');
    expect(status.textContent ?? '').toMatch(/1.*12.*件.*全.*50.*件/);
  });
});
