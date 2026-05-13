// 004-design-brushup US2: ?offset, ?limit, total 対応 (data-model.md §5)
import { describe, it, expect } from 'vitest';
import { listKodawari } from '../list-kodawari';
import type { ApiClient, ApiResult } from '../../infrastructure/api-client';

function makeFakeApi(get: (path: string) => Promise<ApiResult<unknown>>): ApiClient {
  const ok = <T,>(status: number, value: T): ApiResult<T> => ({ ok: true, status, value });
  return {
    get: get as ApiClient['get'],
    post: async <T = unknown,>() => ok(201, null as T),
    put: async <T = unknown,>() => ok(200, null as T),
    delete: async <T = unknown,>() => ok(204, null as T),
  };
}

describe('listKodawari', () => {
  it('returns items[] and total on 200', async () => {
    const api = makeFakeApi(async () => ({
      ok: true,
      status: 200,
      value: {
        items: [
          { id: 'k1', nickname: 'a', frontText: 'x', backText: 'y' },
          { id: 'k2', nickname: 'b', frontText: 'p', backText: 'q' },
        ],
        total: 2,
      },
    }));
    const result = await listKodawari({ api });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.items.length).toBe(2);
      expect(result.value.total).toBe(2);
    }
  });

  it('returns empty array on 200 + empty items (total=0)', async () => {
    const api = makeFakeApi(async () => ({
      ok: true,
      status: 200,
      value: { items: [], total: 0 },
    }));
    const result = await listKodawari({ api });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.items.length).toBe(0);
      expect(result.value.total).toBe(0);
    }
  });

  it('propagates ApiError on 5xx', async () => {
    const api = makeFakeApi(async () => ({
      ok: false,
      error: { status: 500, code: 'INTERNAL_ERROR', message: 'サーバ障害' },
    }));
    const result = await listKodawari({ api });
    expect(result.ok).toBe(false);
  });

  // US2 拡張
  it('sends ?offset=12&limit=12 query string when params given', async () => {
    let calledPath = '';
    const api = makeFakeApi(async (path) => {
      calledPath = path;
      return { ok: true, status: 200, value: { items: [], total: 0 } };
    });
    await listKodawari({ api }, { offset: 12, limit: 12 });
    expect(calledPath).toBe('/api/kodawari?offset=12&limit=12');
  });

  it('sends only ?limit=12 when offset is omitted', async () => {
    let calledPath = '';
    const api = makeFakeApi(async (path) => {
      calledPath = path;
      return { ok: true, status: 200, value: { items: [], total: 0 } };
    });
    await listKodawari({ api }, { limit: 12 });
    expect(calledPath).toBe('/api/kodawari?limit=12');
  });

  it('sends bare /api/kodawari when no params given', async () => {
    let calledPath = '';
    const api = makeFakeApi(async (path) => {
      calledPath = path;
      return { ok: true, status: 200, value: { items: [], total: 0 } };
    });
    await listKodawari({ api });
    expect(calledPath).toBe('/api/kodawari');
  });
});
