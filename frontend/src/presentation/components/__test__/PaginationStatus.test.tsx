// 004-design-brushup Phase 7.5 (T057): 件数インジケータ (FR-008d) の表示要件。
// - total === 0 / total <= pageSize（=1 ページに収まる）→ 何も描画しない
// - 通常時は「a–b件 / 全c件」フォーマットを含む
// - aria-live="polite" でアナウンス
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PaginationStatus } from '../PaginationStatus';

describe('PaginationStatus', () => {
  it('total が 0 のときは何も描画しない', () => {
    const { container } = render(
      <PaginationStatus pageStart={0} pageEnd={0} total={0} pageSize={12} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('1 ページに収まる (total <= pageSize) ときは何も描画しない', () => {
    const { container } = render(
      <PaginationStatus pageStart={1} pageEnd={5} total={5} pageSize={12} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('a–b件 / 全c件 形式で件数を表示する', () => {
    render(<PaginationStatus pageStart={13} pageEnd={24} total={50} pageSize={12} />);
    // テキストは折返しや HTML 要素分割がありうるので部分一致で検証
    expect(screen.getByText(/13/)).toBeInTheDocument();
    expect(screen.getByText(/24/)).toBeInTheDocument();
    expect(screen.getByText(/50/)).toBeInTheDocument();
    // 「件」と「全」も含まれる
    const root = screen.getByTestId('pagination-status');
    expect(root.textContent ?? '').toMatch(/13.*24.*件.*全.*50.*件/);
  });

  it('aria-live="polite" でライブリージョン化される', () => {
    render(<PaginationStatus pageStart={1} pageEnd={12} total={50} pageSize={12} />);
    const root = screen.getByTestId('pagination-status');
    expect(root.getAttribute('aria-live')).toBe('polite');
  });
});
