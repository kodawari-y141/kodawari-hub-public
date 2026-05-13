// 004-design-brushup Phase 7.5 (T060) — replace + loop モデル:
// 「もっと見る」は常時表示（最終ページ後は loop するため hasMore 概念なし）。
// 表示すべきかは親（TopPage）が hasPagination で判定する。
// error / loading / 正常 の 3 状態のみ責務を持つ。

interface Props {
  onClick: () => void;
  loading: boolean;
  error?: string;
}

export function LoadMoreButton({ onClick, loading, error }: Props) {
  if (error !== undefined) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-primary/20 bg-primaryLight px-4 py-3 text-sm text-textPrimary shadow-glass"
      >
        <p className="mb-2">{error}</p>
        <button
          type="button"
          onClick={onClick}
          className="rounded-xl bg-gradient-to-br from-primary via-primary to-primaryDeep px-4 py-2 text-xs font-bold uppercase tracking-[0.06em] text-textOnDark shadow-glass transition hover:shadow-cardHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          もう一度試す
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-busy={loading || undefined}
      className="rounded-2xl bg-gradient-to-br from-primary via-primary to-primaryDeep px-7 py-3 text-sm font-bold uppercase tracking-[0.06em] text-textOnDark shadow-glass transition hover:shadow-cardHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-70"
    >
      {loading ? '読み込み中…' : 'もっと見る'}
    </button>
  );
}
