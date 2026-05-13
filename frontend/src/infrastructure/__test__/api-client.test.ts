import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createApiClient } from '../api-client';
import type { ApiClient } from '../api-client';

// FR-026 / contracts/frontend-api-consumption.md: 全リクエストで credentials: 'include' + cache: 'no-store'。
// レスポンスは Result<T, ApiError> に正規化、ネットワーク失敗は status 0 / NETWORK_ERROR。

type FetchCall = { url: string; init: RequestInit };

function makeFetchMock(response: Response | Error) {
  const calls: FetchCall[] = [];
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init: init ?? {} });
    if (response instanceof Error) throw response;
    return response;
  });
  return { fn, calls };
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('createApiClient', () => {
  let api: ApiClient;

  beforeEach(() => {
    api = createApiClient();
  });

  it('returns { ok: true } on 200 with JSON body', async () => {
    const { fn } = makeFetchMock(jsonResponse(200, { user: { id: 'u1', nickname: 'やまだ' } }));
    vi.stubGlobal('fetch', fn);
    const result = await api.get<{ user: { id: string; nickname: string } }>('/api/users/me');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.user.nickname).toBe('やまだ');
  });

  it('returns { ok: false } with status/code/message on 400', async () => {
    const { fn } = makeFetchMock(
      jsonResponse(400, { error: { code: 'VALIDATION_ERROR', message: '入力エラー' } }),
    );
    vi.stubGlobal('fetch', fn);
    const result = await api.post('/api/users', { nickname: '' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.status).toBe(400);
      expect(result.error.code).toBe('VALIDATION_ERROR');
      expect(result.error.message).toBe('入力エラー');
    }
  });

  it('returns INTERNAL_ERROR on 500 (no body code)', async () => {
    const { fn } = makeFetchMock(jsonResponse(500, {}));
    vi.stubGlobal('fetch', fn);
    const result = await api.get('/api/kodawari');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.status).toBe(500);
      expect(result.error.code).toBe('INTERNAL_ERROR');
    }
  });

  it('returns NETWORK_ERROR (status 0) when fetch rejects', async () => {
    const { fn } = makeFetchMock(new TypeError('failed to fetch'));
    vi.stubGlobal('fetch', fn);
    const result = await api.get('/api/users/me');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.status).toBe(0);
      expect(result.error.code).toBe('NETWORK_ERROR');
    }
  });

  it('always sends credentials: "include" and cache: "no-store"', async () => {
    const { fn, calls } = makeFetchMock(jsonResponse(200, {}));
    vi.stubGlobal('fetch', fn);
    await api.get('/api/users/me');
    await api.post('/api/users', { nickname: 'a' });
    await api.put('/api/kodawari/me', { frontText: 'x', backText: 'y' });
    await api.delete('/api/kodawari/me');
    expect(calls.length).toBe(4);
    for (const c of calls) {
      expect(c.init.credentials).toBe('include');
      expect(c.init.cache).toBe('no-store');
    }
  });

  it('sets Content-Type only when body is present', async () => {
    const { fn, calls } = makeFetchMock(jsonResponse(200, {}));
    vi.stubGlobal('fetch', fn);
    await api.get('/api/x');
    await api.post('/api/y', { a: 1 });
    expect(calls.length).toBe(2);
    const headers0 = new Headers(calls[0]!.init.headers as HeadersInit);
    const headers1 = new Headers(calls[1]!.init.headers as HeadersInit);
    expect(headers0.get('content-type')).toBe(null);
    expect(headers1.get('content-type')).toContain('application/json');
  });

  it('exposes 201 / 200 distinction via res.status field on success', async () => {
    const { fn } = makeFetchMock(jsonResponse(201, { kodawari: { id: 'k1' } }));
    vi.stubGlobal('fetch', fn);
    const result = await api.put('/api/kodawari/me', { frontText: 'x', backText: 'y' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.status).toBe(201);
  });

  it('treats 204 No Content as ok with value: null', async () => {
    const { fn } = makeFetchMock(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fn);
    const result = await api.delete('/api/kodawari/me');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.status).toBe(204);
      expect(result.value).toBeNull();
    }
  });
});
