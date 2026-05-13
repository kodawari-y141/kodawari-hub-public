// 004-design-brushup US4 (FR-015):
// 新ワードマーク「Kodawari · Hub」（中点をブランド色で強調） + 新タイポ + ガラス調背景。
// 機能挙動は不変（クリックでトップへ、認証時のみ「自分のこだわり」リンク表示）。

import { useAuth } from '../hooks/auth-context';
import { useRouter } from '../router/router';

export function TopBar() {
  const { status } = useAuth();
  const { navigate } = useRouter();
  return (
    <header className="kh-glass sticky top-0 z-40 flex items-center justify-between border-b border-white/40 px-5 py-3 font-sans shadow-glass">
      <button
        type="button"
        onClick={() => navigate('/')}
        aria-label="トップへ"
        className="text-lg font-extrabold tracking-tight text-textPrimary rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span>Kodawari</span>
        <span data-testid="brand-dot" className="mx-1 text-primary">
          ·
        </span>
        <span>Hub</span>
      </button>
      {status === 'authenticated' && (
        <nav>
          <button
            type="button"
            onClick={() => navigate('/me')}
            className="rounded-xl border border-primary/20 bg-white/70 px-4 py-2 text-xs font-bold uppercase tracking-[0.08em] text-textPrimary shadow-inner transition hover:bg-primaryLight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            自分のこだわり
          </button>
        </nav>
      )}
    </header>
  );
}
