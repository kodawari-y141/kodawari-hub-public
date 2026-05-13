// 004-design-brushup Phase 7.5 (T058 / FR-008d): replace + loop ページネーションの
// 現在閲覧位置を「a–b件 / 全c件」形式で表示するライブリージョン。
//
// 1 ページに収まる総件数 (total <= pageSize) または 0 件のときはレンダリングしない。
// sticky フッタ内で「もっと見る」ボタンと横並びにする想定。

interface Props {
  pageStart: number;
  pageEnd: number;
  total: number;
  pageSize: number;
}

export function PaginationStatus({ pageStart, pageEnd, total, pageSize }: Props) {
  if (total <= 0) return null;
  if (total <= pageSize) return null;
  return (
    <p
      data-testid="pagination-status"
      aria-live="polite"
      className="text-sm font-medium tabular-nums text-textSecondary"
    >
      <span className="text-textPrimary">
        {pageStart}–{pageEnd}
      </span>
      <span className="ml-0.5">件</span>
      <span className="mx-2 text-textSecondary/50" aria-hidden="true">
        /
      </span>
      <span>全 {total} 件</span>
    </p>
  );
}
