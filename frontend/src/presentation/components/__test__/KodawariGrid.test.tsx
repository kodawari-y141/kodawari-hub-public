// 004-design-brushup US2 (FR-007 / FR-016)
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AuthProvider } from '../../hooks/auth-context';
import type { GetMe } from '../../hooks/auth-context';
import { KodawariGrid } from '../KodawariGrid';

const unauth: GetMe = async () => ({ ok: true, value: null });

function makeItems(n: number): Array<{
  id: string;
  nickname: string;
  frontText: string;
  backText: string;
}> {
  return Array.from({ length: n }, (_, i) => ({
    id: `k${i}`,
    nickname: `nick${i}`,
    frontText: `front${i}`,
    backText: `back${i}`,
  }));
}

describe('KodawariGrid', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders EmptyState when items is empty', async () => {
    render(
      <AuthProvider getMe={unauth}>
        <KodawariGrid items={[]} />
      </AuthProvider>,
    );
    // EmptyState は未ログイン時「ニックネームを登録すると」を含む文言を出す
    // AuthProvider の getMe が解決する (status: loading -> unauthenticated) のを待つ
    expect(await screen.findByText(/ニックネームを登録すると/)).toBeInTheDocument();
  });

  it('renders one button[aria-pressed] per item (FR-007)', () => {
    render(
      <AuthProvider getMe={unauth}>
        <KodawariGrid items={makeItems(6)} />
      </AuthProvider>,
    );
    const cards = screen.getAllByRole('button');
    // 各 KodawariCard が button[aria-pressed] を持つ
    const pressed = cards.filter((b) => b.hasAttribute('aria-pressed'));
    expect(pressed.length).toBe(6);
  });

  it('grid container uses responsive Tailwind columns (FR-016)', () => {
    const { container } = render(
      <AuthProvider getMe={unauth}>
        <KodawariGrid items={makeItems(3)} />
      </AuthProvider>,
    );
    const grid = container.querySelector('[data-testid="kodawari-grid"]');
    expect(grid).toBeTruthy();
    const cls = grid?.className ?? '';
    expect(cls).toMatch(/grid-cols-1/);
    expect(cls).toMatch(/sm:grid-cols-2/);
    expect(cls).toMatch(/lg:grid-cols-3/);
  });
});
