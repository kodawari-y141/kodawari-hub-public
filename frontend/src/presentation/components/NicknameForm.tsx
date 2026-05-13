// US1 ヒーロー領域: 未認証ユーザー向けニックネーム入力フォーム。
// Clarifications Q1: モーダルや専用ルートではなく、TopPage `/` のヒーロー領域に **インライン** で配置する。

import { useState } from 'react';
import { useAuth } from '../hooks/auth-context';
import { createApiClient } from '../../infrastructure/api-client';
import { registerUser } from '../../usecase/register-user';
import { parseNickname } from '../../domain/nickname';

export function NicknameForm() {
  const { refresh, showBanner } = useAuth();
  const [nickname, setNickname] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFieldError(null);
    const local = parseNickname(nickname);
    if (!local.ok) {
      setFieldError(local.message);
      return;
    }
    setSubmitting(true);
    const api = createApiClient();
    const result = await registerUser({ api }, { nickname: local.value });
    setSubmitting(false);
    if (!result.ok) {
      // 400 はフィールド近傍、409/5xx は Banner にする
      if (result.error.code === 'VALIDATION_ERROR') {
        setFieldError(result.error.message);
        return;
      }
      if (result.error.status >= 500) {
        showBanner({ kind: 'error', message: '時間を置いて再度お試しください' });
        return;
      }
      showBanner({ kind: 'error', message: result.error.message });
      // 409 SESSION_ALREADY_EXISTS は refresh で復帰を試みる
      if (result.error.status === 409) await refresh();
      return;
    }
    showBanner({ kind: 'success', message: `ようこそ、${result.value.user.nickname}さん` });
    await refresh();
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 font-sans">
      <label
        htmlFor="nickname"
        className="text-[11px] font-bold uppercase tracking-[0.18em] text-textSecondary"
      >
        ニックネーム
      </label>
      <div className="rounded-xl border border-primary/20 bg-white/80 shadow-inner">
        <input
          id="nickname"
          name="nickname"
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          autoComplete="off"
          maxLength={60}
          aria-invalid={fieldError !== null}
          aria-describedby={fieldError ? 'nickname-error' : undefined}
          className="w-full bg-transparent px-4 py-3 text-base text-textPrimary outline-none placeholder:text-textSecondary"
        />
      </div>
      {fieldError !== null && (
        <p id="nickname-error" className="text-sm text-red-700">
          {fieldError}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        aria-busy={submitting || undefined}
        className="w-full rounded-xl bg-gradient-to-br from-primary via-primary to-primaryDeep px-7 py-3.5 text-sm font-bold uppercase tracking-[0.06em] text-textOnDark shadow-glass transition hover:shadow-cardHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
      >
        {submitting ? '送信中…' : 'はじめる'}
      </button>
    </form>
  );
}

// React 19: 型エイリアス。React import なしで使えるよう minimal alias。
type FormEvent<T> = import('react').FormEvent<T>;
