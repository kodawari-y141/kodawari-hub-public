// 004-design-brushup Phase 7.5 (T055): replace + loop モデルの useKodawariList を検証する。
// 重要なポイント:
//   - 「もっと見る」は append しない（取得した次の N 件で差し替える）
//   - 末尾を超える offset を要求された場合は loop（offset=0 に戻す）
//   - pageStart / pageEnd インジケータ用の値を露出する
import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import type { ApiClient, ApiResult } from '../../../infrastructure/api-client';
import { useKodawariList } from '../use-kodawari-list';

function card(id: number) {
  return {
    id: `k${id}`,
    nickname: `n${id}`,
    frontText: `front${id}`,
    backText: `back${id}`,
  };
}

interface Capture {
  paths: string[];
}

function makeApi(handlers: Record<string, () => ApiResult<unknown>>, capture?: Capture): ApiClient {
  const get = async <T,>(path: string): Promise<ApiResult<T>> => {
    capture?.paths.push(path);
    // クエリ順序に依存しないキーで探索
    for (const [k, fn] of Object.entries(handlers)) {
      if (path === k || path.startsWith(`${k}?`) || path === `/api/kodawari?${k}`) {
        return fn() as ApiResult<T>;
      }
      // 単純なフィールド一致 (offset / limit) を順不同に許容
      if (k.startsWith('match:')) {
        const required = k.slice(6).split('&');
        const qs = path.split('?')[1] ?? '';
        const all = required.every((r) => qs.split('&').includes(r));
        if (all) return fn() as ApiResult<T>;
      }
    }
    throw new Error(`unexpected GET ${path}`);
  };
  return {
    get,
    post: async () => ({ ok: false, error: { status: 0, code: 'X', message: 'x' } }),
    put: async () => ({ ok: false, error: { status: 0, code: 'X', message: 'x' } }),
    delete: async () => ({ ok: false, error: { status: 0, code: 'X', message: 'x' } }),
  };
}

describe('useKodawariList (replace + loop)', () => {
  let capture: Capture;

  beforeEach(() => {
    capture = { paths: [] };
  });

  it('loadInitial で 1 ページ目 (offset=0) を取得し、pageStart=1 / pageEnd=items.length を返す', async () => {
    const items = Array.from({ length: 12 }, (_, i) => card(i + 1));
    const api = makeApi(
      {
        'match:offset=0&limit=12': () => ({ ok: true, status: 200, value: { items, total: 50 } }),
      },
      capture,
    );

    const { result } = renderHook(() => useKodawariList(api));
    await waitFor(() => expect(result.current.status).toBe('loaded'));

    expect(result.current.items).toHaveLength(12);
    expect(result.current.total).toBe(50);
    expect(result.current.currentOffset).toBe(0);
    expect(result.current.pageStart).toBe(1);
    expect(result.current.pageEnd).toBe(12);
  });

  it('loadMore は items を append せず差し替え、currentOffset と pageStart/pageEnd が更新される', async () => {
    const page1 = Array.from({ length: 12 }, (_, i) => card(i + 1));
    const page2 = Array.from({ length: 12 }, (_, i) => card(i + 13));
    const api = makeApi(
      {
        'match:offset=0&limit=12': () => ({ ok: true, status: 200, value: { items: page1, total: 50 } }),
        'match:offset=12&limit=12': () => ({ ok: true, status: 200, value: { items: page2, total: 50 } }),
      },
      capture,
    );

    const { result } = renderHook(() => useKodawariList(api));
    await waitFor(() => expect(result.current.status).toBe('loaded'));

    await act(async () => {
      await result.current.loadMore();
    });

    expect(result.current.items).toHaveLength(12);
    expect(result.current.items[0]?.id).toBe('k13');
    expect(result.current.items[11]?.id).toBe('k24');
    expect(result.current.currentOffset).toBe(12);
    expect(result.current.pageStart).toBe(13);
    expect(result.current.pageEnd).toBe(24);
  });

  it('末尾を超えるページで loadMore を押すと offset=0 にループして 1 ページ目を再取得する', async () => {
    const page1 = Array.from({ length: 12 }, (_, i) => card(i + 1));
    const page4 = Array.from({ length: 4 }, (_, i) => card(i + 37)); // 37-40 で total=40
    const api = makeApi(
      {
        // 1 回目 (loadInitial)
        'match:offset=0&limit=12': () => ({ ok: true, status: 200, value: { items: page1, total: 40 } }),
        'match:offset=12&limit=12': () => ({ ok: true, status: 200, value: { items: Array.from({ length: 12 }, (_, i) => card(i + 13)), total: 40 } }),
        'match:offset=24&limit=12': () => ({ ok: true, status: 200, value: { items: Array.from({ length: 12 }, (_, i) => card(i + 25)), total: 40 } }),
        'match:offset=36&limit=12': () => ({ ok: true, status: 200, value: { items: page4, total: 40 } }),
      },
      capture,
    );

    const { result } = renderHook(() => useKodawariList(api));
    await waitFor(() => expect(result.current.status).toBe('loaded'));

    // offset 12 → 24 → 36（末尾ページ）
    await act(async () => { await result.current.loadMore(); });
    await act(async () => { await result.current.loadMore(); });
    await act(async () => { await result.current.loadMore(); });

    expect(result.current.currentOffset).toBe(36);
    expect(result.current.items).toHaveLength(4);

    // 末尾の次は loop して offset=0 を再取得
    await act(async () => { await result.current.loadMore(); });

    // 直前の paths の末尾には offset=0 を含む再リクエストが入っていること
    const last = capture.paths[capture.paths.length - 1] ?? '';
    expect(last).toMatch(/offset=0/);
    expect(result.current.currentOffset).toBe(0);
    expect(result.current.pageStart).toBe(1);
  });

  it('total <= pageSize なら hasPagination が false（親が UI を隠せる）', async () => {
    const items = Array.from({ length: 5 }, (_, i) => card(i + 1));
    const api = makeApi(
      {
        'match:offset=0&limit=12': () => ({ ok: true, status: 200, value: { items, total: 5 } }),
      },
      capture,
    );

    const { result } = renderHook(() => useKodawariList(api));
    await waitFor(() => expect(result.current.status).toBe('loaded'));

    expect(result.current.hasPagination).toBe(false);
    expect(result.current.pageStart).toBe(1);
    expect(result.current.pageEnd).toBe(5);
  });
});
