// AuthContext + MessageBanner state を 1 つの Provider で集約管理する。
// Cookie は HttpOnly のためフロントから直接読まず、`getMe` の結果 (200 / 401 / 5xx) で状態を判定する。
//
// MessageBanner の状態を AuthContext と同じ Provider に同居させる理由は、
// (a) アプリ全体で 1 箇所の banner を持つこと (Clarifications Q3)、
// (b) 個別の Context を量産すると Constitution IV (YAGNI) に反するため。

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { User } from '../../domain/user';
import type { ApiError } from '../../domain/api-error';
import type { Result } from '../../domain/result';

export type AuthStatus = 'loading' | 'unauthenticated' | 'authenticated';

export type Banner =
  | null
  | { kind: 'success'; message: string }
  | { kind: 'error'; message: string };

export interface AuthContextValue {
  status: AuthStatus;
  me: User | null;
  refresh: () => Promise<void>;
  banner: Banner;
  showBanner: (b: Exclude<Banner, null>) => void;
  dismissBanner: () => void;
}

// AuthProvider は外部から `getMe` を受け取る。これにより:
// - Phase 2 のテストでは fake `getMe` を注入して状態遷移を検証できる
// - 実本番では App.tsx で `getMe` Use Case (Infrastructure 経由) を組み立てて渡す
export type GetMe = () => Promise<Result<{ user: User } | null, ApiError>>;

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ getMe, children }: { getMe: GetMe; children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [me, setMe] = useState<User | null>(null);
  const [banner, setBanner] = useState<Banner>(null);
  // StrictMode で useEffect が 2 度走るのを抑止しつつ、refresh は何度でも呼べるよう独立させる
  const initialized = useRef(false);

  const refresh = useCallback(async () => {
    const result = await getMe();
    if (!result.ok) {
      // 5xx / NETWORK_ERROR は unauthenticated にフォールバック + banner を上に出す
      setStatus('unauthenticated');
      setMe(null);
      setBanner({ kind: 'error', message: result.error.message });
      return;
    }
    if (result.value === null) {
      // 401 → 未認証 (正常な未認証フロー)
      setStatus('unauthenticated');
      setMe(null);
      return;
    }
    setStatus('authenticated');
    setMe(result.value.user);
  }, [getMe]);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    void refresh();
  }, [refresh]);

  const showBanner = useCallback((b: Exclude<Banner, null>) => {
    setBanner(b);
  }, []);

  const dismissBanner = useCallback(() => {
    setBanner(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, me, refresh, banner, showBanner, dismissBanner }),
    [status, me, refresh, banner, showBanner, dismissBanner],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth は <AuthProvider> 配下でのみ使用できます');
  }
  return ctx;
}
