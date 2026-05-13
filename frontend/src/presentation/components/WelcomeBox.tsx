// 認証済みユーザーがトップ画面 `/` を訪問したときにヒーロー領域に出す案内。
// Clarifications Q1: 同じ位置を「ようこそ + 自分のこだわりリンク」に差し替える。
import { useAuth } from '../hooks/auth-context';
import { useRouter } from '../router/router';

export function WelcomeBox() {
  const { me } = useAuth();
  const { navigate } = useRouter();
  if (!me) return null;
  return (
    <div className="flex flex-col items-start gap-4 font-sans">
      <p className="text-lg font-bold tracking-tight text-textPrimary">
        ようこそ、<span className="text-primary">{me.nickname}</span>さん
      </p>
      <button
        type="button"
        onClick={() => navigate('/me')}
        className="w-full rounded-xl bg-gradient-to-br from-primary via-primary to-primaryDeep px-7 py-3.5 text-sm font-bold uppercase tracking-[0.06em] text-textOnDark shadow-glass transition hover:shadow-cardHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        自分のこだわりを編集する
      </button>
    </div>
  );
}
