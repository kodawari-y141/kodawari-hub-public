import { describe, it, expect } from 'vitest';
import { registerUser } from '../register-user';
import type { ApiClient, ApiResult } from '../../infrastructure/api-client';

function makeFakeApi(overrides: Partial<{
  post: (path: string, body: unknown) => Promise<ApiResult<unknown>>;
}> = {}): ApiClient {
  const ok = <T,>(status: number, value: T): ApiResult<T> => ({ ok: true, status, value });
  return {
    get: async <T = unknown,>() => ok(200, null as T),
    post: overrides.post
      ? (overrides.post as ApiClient['post'])
      : (async <T = unknown,>() => ok(201, null as T)),
    put: async <T = unknown,>() => ok(200, null as T),
    delete: async <T = unknown,>() => ok(204, null as T),
  };
}

describe('registerUser', () => {
  it('returns user on 201', async () => {
    const api = makeFakeApi({
      post: async () => ({
        ok: true,
        status: 201,
        value: { user: { id: 'u1', nickname: 'やまだ' } },
      }),
    });
    const result = await registerUser({ api }, { nickname: 'やまだ' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.user.nickname).toBe('やまだ');
  });

  it('returns VALIDATION_ERROR locally when nickname is empty (no API call)', async () => {
    let called = false;
    const api = makeFakeApi({
      post: async () => {
        called = true;
        return { ok: true, status: 201, value: null };
      },
    });
    const result = await registerUser({ api }, { nickname: '   ' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('VALIDATION_ERROR');
    expect(called).toBe(false);
  });

  it('passes through SESSION_ALREADY_EXISTS (409)', async () => {
    const api = makeFakeApi({
      post: async () => ({
        ok: false,
        error: { status: 409, code: 'SESSION_ALREADY_EXISTS', message: '既にセッションがあります' },
      }),
    });
    const result = await registerUser({ api }, { nickname: 'やまだ' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('SESSION_ALREADY_EXISTS');
  });

  it('passes through server VALIDATION_ERROR (400)', async () => {
    const api = makeFakeApi({
      post: async () => ({
        ok: false,
        error: { status: 400, code: 'VALIDATION_ERROR', message: 'バックエンド検証エラー' },
      }),
    });
    // 21 文字に揃えて手前で弾かれないようにするか、API 側で 400 を返す状況を作る:
    // 1〜20 grapheme 内なら手前で通り、API 結果が伝播する
    const result = await registerUser({ api }, { nickname: 'ねこ' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toBe('バックエンド検証エラー');
  });
});
