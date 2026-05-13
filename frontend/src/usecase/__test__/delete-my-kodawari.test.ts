import { describe, it, expect } from 'vitest';
import { deleteMyKodawari } from '../delete-my-kodawari';
import type { ApiClient, ApiResult } from '../../infrastructure/api-client';

function makeFakeApi(del: (path: string) => Promise<ApiResult<unknown>>): ApiClient {
  const ok = <T,>(status: number, value: T): ApiResult<T> => ({ ok: true, status, value });
  return {
    get: async <T = unknown,>() => ok(200, null as T),
    post: async <T = unknown,>() => ok(201, null as T),
    put: async <T = unknown,>() => ok(200, null as T),
    delete: del as ApiClient['delete'],
  };
}

describe('deleteMyKodawari', () => {
  it('returns { deleted: true } on 204', async () => {
    const api = makeFakeApi(async () => ({ ok: true, status: 204, value: null }));
    const result = await deleteMyKodawari({ api });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.deleted).toBe(true);
  });

  it('propagates UNAUTHORIZED on 401', async () => {
    const api = makeFakeApi(async () => ({
      ok: false,
      error: { status: 401, code: 'UNAUTHORIZED', message: '未認証' },
    }));
    const result = await deleteMyKodawari({ api });
    expect(result.ok).toBe(false);
  });

  it('propagates ApiError on 5xx', async () => {
    const api = makeFakeApi(async () => ({
      ok: false,
      error: { status: 500, code: 'INTERNAL_ERROR', message: 'サーバ障害' },
    }));
    const result = await deleteMyKodawari({ api });
    expect(result.ok).toBe(false);
  });
});
