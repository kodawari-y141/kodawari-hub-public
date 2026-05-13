import { describe, it, expect } from 'vitest';
import { getMe } from '../get-me';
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

describe('getMe', () => {
  it('returns user on 200', async () => {
    const api = makeFakeApi(async () => ({
      ok: true,
      status: 200,
      value: { user: { id: 'u1', nickname: 'やまだ' } },
    }));
    const result = await getMe({ api });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).not.toBeNull();
      if (result.value !== null) expect(result.value.user.nickname).toBe('やまだ');
    }
  });

  it('returns null on 401 (treated as a normal unauthenticated state)', async () => {
    const api = makeFakeApi(async () => ({
      ok: false,
      error: { status: 401, code: 'UNAUTHORIZED', message: '未認証' },
    }));
    const result = await getMe({ api });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBeNull();
  });

  it('propagates ApiError on 5xx', async () => {
    const api = makeFakeApi(async () => ({
      ok: false,
      error: { status: 500, code: 'INTERNAL_ERROR', message: 'サーバ障害' },
    }));
    const result = await getMe({ api });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.status).toBe(500);
      expect(result.error.code).toBe('INTERNAL_ERROR');
    }
  });
});
