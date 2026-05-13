// US2: 自分のこだわり (表 / 裏) を upsert / delete する。
// 未登録モード: 両入力空、保存ボタンで POST/PUT → 201 → 「登録しました」
// 編集モード:   既存値を初期表示、保存で 200 → 「更新しました」、削除で 204 → 未登録モードに戻る

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../hooks/auth-context';
import { createApiClient } from '../../infrastructure/api-client';
import { upsertMyKodawari } from '../../usecase/upsert-my-kodawari';
import { deleteMyKodawari } from '../../usecase/delete-my-kodawari';
import { parseKodawariText } from '../../domain/kodawari-text';
import type { MyKodawari } from '../../domain/kodawari';
import { GlassPanel } from './GlassPanel';

interface Props {
  initial: MyKodawari | null;
  onSaved: (k: MyKodawari, created: boolean) => void;
  onDeleted: () => void;
}

export function MyKodawariForm({ initial, onSaved, onDeleted }: Props) {
  const { refresh, showBanner } = useAuth();
  const [frontText, setFrontText] = useState(initial?.frontText ?? '');
  const [backText, setBackText] = useState(initial?.backText ?? '');
  const [frontError, setFrontError] = useState<string | null>(null);
  const [backError, setBackError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFrontError(null);
    setBackError(null);
    const f = parseKodawariText(frontText);
    if (!f.ok) {
      setFrontError(f.message);
      return;
    }
    const b = parseKodawariText(backText);
    if (!b.ok) {
      setBackError(b.message);
      return;
    }
    setSubmitting(true);
    const api = createApiClient();
    const result = await upsertMyKodawari({ api }, { frontText: f.value, backText: b.value });
    setSubmitting(false);
    if (!result.ok) {
      if (result.error.code === 'VALIDATION_ERROR') {
        // backend が返した個別のエラー文言を共通バナーに出す
        showBanner({ kind: 'error', message: result.error.message });
        return;
      }
      if (result.error.status === 401) {
        await refresh();
        return;
      }
      if (result.error.status >= 500) {
        showBanner({ kind: 'error', message: '時間を置いて再度お試しください' });
        return;
      }
      showBanner({ kind: 'error', message: result.error.message });
      return;
    }
    showBanner({
      kind: 'success',
      message: result.value.created ? '登録しました' : '更新しました',
    });
    onSaved(result.value.kodawari, result.value.created);
  };

  const onDelete = async () => {
    if (!initial) return;
    const ok = window.confirm('自分のこだわりを削除します。よろしいですか?');
    if (!ok) return;
    setDeleting(true);
    const api = createApiClient();
    const result = await deleteMyKodawari({ api });
    setDeleting(false);
    if (!result.ok) {
      if (result.error.status === 401) {
        await refresh();
        return;
      }
      if (result.error.status >= 500) {
        showBanner({ kind: 'error', message: '時間を置いて再度お試しください' });
        return;
      }
      showBanner({ kind: 'error', message: result.error.message });
      return;
    }
    showBanner({ kind: 'success', message: '削除しました' });
    setFrontText('');
    setBackText('');
    onDeleted();
  };

  return (
    <GlassPanel className="p-6 sm:p-8 font-sans">
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label
            htmlFor="frontText"
            className="text-[11px] font-bold uppercase tracking-[0.18em] text-textSecondary"
          >
            表のこだわり (1〜100 文字)
          </label>
          <div className="rounded-xl border border-primary/20 bg-white/80 shadow-inner">
            <textarea
              id="frontText"
              name="frontText"
              value={frontText}
              onChange={(e) => setFrontText(e.target.value)}
              rows={3}
              aria-invalid={frontError !== null}
              aria-describedby={frontError ? 'frontText-error' : undefined}
              className="w-full resize-y bg-transparent px-4 py-3 text-base text-textPrimary outline-none placeholder:text-textSecondary"
            />
          </div>
          {frontError && (
            <p id="frontText-error" className="text-sm text-red-700">
              {frontError}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label
            htmlFor="backText"
            className="text-[11px] font-bold uppercase tracking-[0.18em] text-textSecondary"
          >
            裏のこだわり (1〜100 文字)
          </label>
          <div className="rounded-xl border border-primary/20 bg-white/80 shadow-inner">
            <textarea
              id="backText"
              name="backText"
              value={backText}
              onChange={(e) => setBackText(e.target.value)}
              rows={3}
              aria-invalid={backError !== null}
              aria-describedby={backError ? 'backText-error' : undefined}
              className="w-full resize-y bg-transparent px-4 py-3 text-base text-textPrimary outline-none placeholder:text-textSecondary"
            />
          </div>
          {backError && (
            <p id="backText-error" className="text-sm text-red-700">
              {backError}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting || undefined}
            className="rounded-xl bg-gradient-to-br from-primary via-primary to-primaryDeep px-6 py-3 text-sm font-bold uppercase tracking-[0.06em] text-textOnDark shadow-glass transition hover:shadow-cardHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
          >
            {submitting ? '保存中…' : '保存する'}
          </button>
          {initial && (
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting}
              aria-busy={deleting || undefined}
              className="rounded-xl border border-red-300 bg-white/70 px-5 py-3 text-sm font-bold uppercase tracking-[0.06em] text-red-700 shadow-inner transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
            >
              {deleting ? '削除中…' : '削除する'}
            </button>
          )}
        </div>
      </form>
    </GlassPanel>
  );
}
