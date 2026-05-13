// 全画面共通のメッセージ表示エリア (Clarifications Q3 / FR-015 / FR-016)。
// 004-design-brushup: フロストガラス調 + 新カラートークン適用。
// success → role="status"、error → role="alert"。自動消去なし、閉じるボタン or 次操作で消える。

import { useAuth } from '../hooks/auth-context';

export function MessageBanner() {
  const { banner, dismissBanner } = useAuth();
  if (!banner) return null;

  const role = banner.kind === 'error' ? 'alert' : 'status';
  const baseClass =
    'kh-glass fixed top-0 inset-x-0 z-50 flex items-center justify-between gap-4 border-b border-white/40 px-5 py-3 text-sm font-medium font-sans shadow-glass';
  const tone =
    banner.kind === 'error'
      ? 'text-red-800'
      : banner.kind === 'success'
        ? 'text-textPrimary'
        : 'text-textPrimary';

  return (
    <div role={role} className={`${baseClass} ${tone}`}>
      <span className="flex-1">{banner.message}</span>
      <button
        type="button"
        onClick={dismissBanner}
        aria-label="メッセージを閉じる"
        className="ml-2 rounded-md px-2 py-1 text-xs uppercase tracking-[0.08em] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        閉じる
      </button>
    </div>
  );
}
