// 共通ロード表示。FR-014 / FR-016: aria-busy + role="status" の両方を備える。
// 004-design-brushup: 新トークン (font-sans + textSecondary) へ揃える。
export function LoadingIndicator({ label = '読み込み中…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="py-6 text-center font-sans text-sm tracking-wide text-textSecondary"
    >
      {label}
    </div>
  );
}
