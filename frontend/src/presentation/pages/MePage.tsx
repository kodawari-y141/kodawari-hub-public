// US2: 自分のこだわり編集ページ。
// FR-003 / Clarifications Q1: 未認証時はトップへ replaceState で誘導。
// FR-007: 起動時に getMyKodawari、null なら未登録フォーム、値あり編集フォーム。
import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/auth-context';
import { useRouter } from '../router/router';
import { createApiClient } from '../../infrastructure/api-client';
import { getMyKodawari } from '../../usecase/get-my-kodawari';
import { LoadingIndicator } from '../components/LoadingIndicator';
import { MyKodawariForm } from '../components/MyKodawariForm';
import type { MyKodawari } from '../../domain/kodawari';

type MePageState =
  | { kind: 'loading' }
  | { kind: 'idle:empty' }
  | { kind: 'idle:loaded'; kodawari: MyKodawari }
  | { kind: 'error'; message: string };

export function MePage() {
  const { status, refresh, showBanner } = useAuth();
  const { navigate } = useRouter();
  const [state, setState] = useState<MePageState>({ kind: 'loading' });

  useEffect(() => {
    if (status === 'unauthenticated') {
      navigate('/', { replace: true });
    }
  }, [status, navigate]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    let cancelled = false;
    void (async () => {
      const api = createApiClient();
      const result = await getMyKodawari({ api });
      if (cancelled) return;
      if (!result.ok) {
        if (result.error.status === 401) {
          await refresh();
          return;
        }
        const message =
          result.error.status >= 500 ? '時間を置いて再度お試しください' : result.error.message;
        showBanner({ kind: 'error', message });
        setState({ kind: 'error', message });
        return;
      }
      if (result.value.kodawari === null) {
        setState({ kind: 'idle:empty' });
      } else {
        setState({ kind: 'idle:loaded', kodawari: result.value.kodawari });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, refresh, showBanner]);

  if (status !== 'authenticated') return null;

  return (
    <main className="bg-background pb-16 pt-10">
      <div className="mx-auto max-w-2xl px-6 sm:px-10">
        <h1 className="font-sans text-3xl font-black tracking-tight text-textPrimary sm:text-4xl">
          自分の<span className="text-primary">こだわり</span>
        </h1>
        <p className="mb-8 mt-3 text-sm leading-relaxed text-textSecondary">
          表と裏のテキストを 1 件ずつ登録できます。いつでも編集・削除できます。
        </p>
        {state.kind === 'loading' && <LoadingIndicator />}
        {state.kind === 'idle:empty' && (
          <MyKodawariForm
            initial={null}
            onSaved={(k) => setState({ kind: 'idle:loaded', kodawari: k })}
            onDeleted={() => setState({ kind: 'idle:empty' })}
          />
        )}
        {state.kind === 'idle:loaded' && (
          <MyKodawariForm
            initial={state.kodawari}
            onSaved={(k) => setState({ kind: 'idle:loaded', kodawari: k })}
            onDeleted={() => setState({ kind: 'idle:empty' })}
          />
        )}
        {state.kind === 'error' && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-red-700">
            {state.message}
          </p>
        )}
      </div>
    </main>
  );
}
