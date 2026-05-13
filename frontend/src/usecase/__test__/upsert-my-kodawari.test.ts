import { describe, it, expect } from 'vitest';
import { upsertMyKodawari } from '../upsert-my-kodawari';
import type { ApiClient, ApiResult } from '../../infrastructure/api-client';

function makeFakeApi(put: (path: string, body: unknown) => Promise<ApiResult<unknown>>): ApiClient {
  const ok = <T,>(status: number, value: T): ApiResult<T> => ({ ok: true, status, value });
  return {
    get: async <T = unknown,>() => ok(200, null as T),
    post: async <T = unknown,>() => ok(201, null as T),
    put: put as ApiClient['put'],
    delete: async <T = unknown,>() => ok(204, null as T),
  };
}

describe('upsertMyKodawari', () => {
  it('returns { created: true } on 201', async () => {
    const api = makeFakeApi(async () => ({
      ok: true,
      status: 201,
      value: { kodawari: { id: 'k1', frontText: 'a', backText: 'b' } },
    }));
    const result = await upsertMyKodawari({ api }, { frontText: 'a', backText: 'b' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.created).toBe(true);
      expect(result.value.kodawari.frontText).toBe('a');
    }
  });

  it('returns { created: false } on 200 (update)', async () => {
    const api = makeFakeApi(async () => ({
      ok: true,
      status: 200,
      value: { kodawari: { id: 'k1', frontText: 'a', backText: 'b' } },
    }));
    const result = await upsertMyKodawari({ api }, { frontText: 'a', backText: 'b' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.created).toBe(false);
  });

  it('returns VALIDATION_ERROR locally when frontText is empty (no API call)', async () => {
    let called = false;
    const api = makeFakeApi(async () => {
      called = true;
      return { ok: true, status: 201, value: null };
    });
    const result = await upsertMyKodawari({ api }, { frontText: '   ', backText: 'b' });
    expect(result.ok).toBe(false);
    expect(called).toBe(false);
  });

  it('returns VALIDATION_ERROR locally when backText exceeds 100 grapheme', async () => {
    let called = false;
    const api = makeFakeApi(async () => {
      called = true;
      return { ok: true, status: 201, value: null };
    });
    const result = await upsertMyKodawari({ api }, { frontText: 'a', backText: 'あ'.repeat(101) });
    expect(result.ok).toBe(false);
    expect(called).toBe(false);
  });

  it('propagates UNAUTHORIZED on 401', async () => {
    const api = makeFakeApi(async () => ({
      ok: false,
      error: { status: 401, code: 'UNAUTHORIZED', message: '未認証' },
    }));
    const result = await upsertMyKodawari({ api }, { frontText: 'a', backText: 'b' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.status).toBe(401);
  });
});
