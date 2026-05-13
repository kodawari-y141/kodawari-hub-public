// 404 ページ。004-design-brushup: 控えめな装飾モチーフ + 新タイポへ刷新。
import { useRouter } from '../router/router';
import { MotifSquiggle, MotifPlus } from '../components/MemphisMotifs';

export function NotFoundPage() {
  const { navigate } = useRouter();
  return (
    <main className="relative bg-background pb-20 pt-16">
      <div
        className="pointer-events-none absolute inset-x-0 top-12 flex justify-center opacity-50"
        aria-hidden="true"
      >
        <MotifSquiggle color="#A31E3A" width={160} stroke={3} />
      </div>
      <div
        className="pointer-events-none absolute right-10 top-20 opacity-50"
        aria-hidden="true"
      >
        <MotifPlus color="#231e1c" size={18} stroke={3} />
      </div>
      <div className="relative mx-auto max-w-2xl px-6 text-center sm:px-10">
        <h1 className="font-sans text-3xl font-black tracking-tight text-primary sm:text-4xl">
          ページが見つかりません
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-textSecondary">
          URL をご確認のうえ、トップから操作してください。
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-8 rounded-xl bg-gradient-to-br from-primary via-primary to-primaryDeep px-6 py-3 text-sm font-bold uppercase tracking-[0.06em] text-textOnDark shadow-glass transition hover:shadow-cardHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          トップへ戻る
        </button>
      </div>
    </main>
  );
}
