// 004-design-brushup Phase 7.5 (T059): replace + loop モデルに合わせ hasMore を撤廃。
// LoadMoreButton は親が「表示するかどうか」を決め、本体は常時ボタンを描画する。
// loading / error / 正常 の 3 状態のみ責務を持つ。
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoadMoreButton } from '../LoadMoreButton';

describe('LoadMoreButton', () => {
  it('通常時は「もっと見る」ボタンを表示する', () => {
    render(<LoadMoreButton loading={false} onClick={() => {}} />);
    expect(
      screen.getByRole('button', { name: /もっと見る/ }),
    ).toBeInTheDocument();
  });

  it('loading=true で disabled + 進行表示 + aria-busy=true (FR-008b)', () => {
    render(<LoadMoreButton loading onClick={() => {}} />);
    const btn = screen.getByRole('button');
    expect(btn.hasAttribute('disabled')).toBe(true);
    expect(btn.getAttribute('aria-busy')).toBe('true');
    expect(btn.textContent ?? '').toMatch(/読み込み|loading/i);
  });

  it('クリックで onClick が発火する', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<LoadMoreButton loading={false} onClick={onClick} />);
    await user.click(screen.getByRole('button', { name: /もっと見る/ }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('error を渡すと role="alert" と再試行ボタンが描画される (FR-008b)', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <LoadMoreButton
        loading={false}
        onClick={onClick}
        error="読み込みに失敗しました"
      />,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/読み込みに失敗/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /再試行|再度|もう一度/ }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
