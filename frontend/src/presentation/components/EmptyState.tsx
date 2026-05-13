// 004-design-brushup US3: 一覧 0 件のときに表示する空状態 (FR-013 / 残置 SC-001)。
// 認証状態で CTA を出し分ける（既存ロジックを踏襲）。
// 新意匠: クリーム背景 + 控えめな装飾モチーフ + 親しみのある余白 + Tailwind 新トークン適用。
import { useAuth } from '../hooks/auth-context';
import { useRouter } from '../router/router';
import { MotifSquiggle, MotifDiamond } from './MemphisMotifs';

export function EmptyState() {
  const { status } = useAuth();
  const { navigate } = useRouter();
  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/15 bg-surface p-10 text-center text-textSecondary shadow-glass">
      {/* 控えめな装飾モチーフ（背景レイヤー） */}
      <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center opacity-40" aria-hidden="true">
        <MotifSquiggle color="#A31E3A" width={120} stroke={3} />
      </div>
      <div className="pointer-events-none absolute left-6 bottom-4 opacity-40" aria-hidden="true">
        <MotifDiamond color="#231e1c" size={10} />
      </div>
      <div className="pointer-events-none absolute right-6 bottom-4 opacity-40" aria-hidden="true">
        <MotifDiamond color="#A31E3A" size={10} />
      </div>

      <p className="relative text-base font-medium text-textPrimary">
        まだこだわりが登録されていません。
      </p>
      {status === 'unauthenticated' && (
        <p className="relative mt-2 text-sm">
          ニックネームを登録すると、あなたが最初の投稿者になれます。
        </p>
      )}
      {status === 'authenticated' && (
        <button
          type="button"
          onClick={() => navigate('/me')}
          className="relative mt-5 rounded-xl bg-gradient-to-br from-primary via-primary to-primaryDeep px-6 py-3 text-sm font-bold uppercase tracking-[0.06em] text-textOnDark shadow-glass transition hover:shadow-cardHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          自分のこだわりを登録する
        </button>
      )}
    </div>
  );
}
