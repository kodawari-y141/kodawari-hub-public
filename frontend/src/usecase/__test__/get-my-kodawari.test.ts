import { describe, it, expect } from 'vitest';
import { getMyKodawari } from '../get-my-kodawari';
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

describe('getMyKodawari', () => {
  it('returns kodawari when registered (200 + value)', async () => {
    const api = makeFakeApi(async () => ({
      ok: true,
      status: 200,
      value: { kodawari: { id: 'k1', frontText: 'a', backText: 'b' } },
    }));
    const result = await getMyKodawari({ api });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.kodawari).not.toBeNull();
      if (result.value.kodawari) expect(result.value.kodawari.frontText).toBe('a');
    }
  });

  it('returns { kodawari: null } when not yet registered (200 + null)', async () => {
    const api = makeFakeApi(async () => ({ ok: true, status: 200, value: { kodawari: null } }));
    const result = await getMyKodawari({ api });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.kodawari).toBeNull();
  });

  it('propagates UNAUTHORIZED on 401', async () => {
    const api = makeFakeApi(async () => ({
      ok: false,
      error: { status: 401, code: 'UNAUTHORIZED', message: '未認証' },
    }));
    const result = await getMyKodawari({ api });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.status).toBe(401);
  });

  it('propagates ApiError on 5xx', async () => {
    const api = makeFakeApi(async () => ({
      ok: false,
      error: { status: 500, code: 'INTERNAL_ERROR', message: 'サーバ障害' },
    }));
    const result = await getMyKodawari({ api });
    expect(result.ok).toBe(false);
  });
});
