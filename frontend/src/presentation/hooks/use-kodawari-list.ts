// 004-design-brushup Phase 7.5 (T056): replace + loop モデルへ書き換え。
// - 「もっと見る」は append しない（戻り値で items を置換する）
// - 末尾を超える offset を要求された場合は offset=0 へループ
// - 件数インジケータ用に pageStart / pageEnd / currentOffset を公開
// - 総件数 <= pageSize（= 1 ページに収まる）場合は hasPagination=false にして親側で UI 全体を隠せる

import { useCallback, useEffect, useState } from 'react';
import type { KodawariCard } from '../../domain/kodawari';
import type { ApiClient } from '../../infrastructure/api-client';
import { listKodawari } from '../../usecase/list-kodawari';

export const KODAWARI_PAGE_SIZE = 12;

export type KodawariListStatus = 'idle' | 'loading' | 'loaded' | 'error';

export interface UseKodawariListResult {
  readonly items: ReadonlyArray<KodawariCard>;
  readonly total: number;
  readonly status: KodawariListStatus;
  readonly error: string | null;
  readonly currentOffset: number;
  readonly pageStart: number;
  readonly pageEnd: number;
  readonly hasPagination: boolean;
  readonly loadInitial: () => Promise<void>;
  readonly loadMore: () => Promise<void>;
}

export function useKodawariList(api: ApiClient): UseKodawariListResult {
  const [items, setItems] = useState<KodawariCard[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<KodawariListStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [currentOffset, setCurrentOffset] = useState(0);

  const fetchAt = useCallback(
    async (offset: number) => {
      setStatus('loading');
      setError(null);
      const r = await listKodawari({ api }, { offset, limit: KODAWARI_PAGE_SIZE });
      if (!r.ok) {
        const msg = r.error.status >= 500
          ? '時間を置いて再度お試しください'
          : r.error.message;
        setStatus('error');
        setError(msg);
        return;
      }
      // replace（append しない）
      setItems(r.value.items ?? []);
      setTotal(r.value.total ?? 0);
      setCurrentOffset(offset);
      setStatus('loaded');
    },
    [api],
  );

  const loadInitial = useCallback(async () => {
    await fetchAt(0);
  }, [fetchAt]);

  const loadMore = useCallback(async () => {
    if (status === 'loading') return;
    // 末尾を超えるならループして先頭ページに戻る (FR-008c)
    const next = currentOffset + KODAWARI_PAGE_SIZE;
    const target = next >= total ? 0 : next;
    await fetchAt(target);
  }, [fetchAt, currentOffset, total, status]);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  // インジケータ向け 1 始まり数値
  const pageStart = items.length === 0 ? 0 : currentOffset + 1;
  const pageEnd = items.length === 0 ? 0 : Math.min(currentOffset + items.length, total);
  const hasPagination = total > KODAWARI_PAGE_SIZE;

  return {
    items,
    total,
    status,
    error,
    currentOffset,
    pageStart,
    pageEnd,
    hasPagination,
    loadInitial,
    loadMore,
  };
}
