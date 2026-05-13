// 共通 fetch ラッパ。すべての API 呼び出しを Result<T, ApiError> に正規化する。
// FR-026: credentials: 'include' + cache: 'no-store' を全リクエストで明示。

import type { Result } from '../domain/result';
import type { ApiError } from '../domain/api-error';

export type ApiOk<T> = { ok: true; status: number; value: T };
export type ApiResult<T> = ApiOk<T> | { ok: false; error: ApiError };

export interface ApiClient {
  get<T = unknown>(path: string): Promise<ApiResult<T>>;
  post<T = unknown>(path: string, body: unknown): Promise<ApiResult<T>>;
  put<T = unknown>(path: string, body: unknown): Promise<ApiResult<T>>;
  delete<T = unknown>(path: string): Promise<ApiResult<T>>;
}

interface RawErrorBody {
  error?: { code?: string; message?: string };
}

async function request<T>(method: string, path: string, body?: unknown): Promise<ApiResult<T>> {
  const init: RequestInit = {
    method,
    credentials: 'include',
    cache: 'no-store',
  };
  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json; charset=utf-8' };
    init.body = JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await fetch(path, init);
  } catch (_e) {
    return {
      ok: false,
      error: {
        status: 0,
        code: 'NETWORK_ERROR',
        message: '通信に失敗しました。回線を確認して再度お試しください',
      },
    };
  }

  // 204 No Content: body 無しの成功
  if (res.status === 204) {
    return { ok: true, status: 204, value: null as T };
  }

  // 成功系: 2xx
  if (res.status >= 200 && res.status < 300) {
    let value: T = null as T;
    try {
      const text = await res.text();
      value = (text.length > 0 ? JSON.parse(text) : null) as T;
    } catch (_e) {
      // パース失敗時も 2xx なら成功扱いで value=null
    }
    return { ok: true, status: res.status, value };
  }

  // エラー系: 4xx / 5xx
  let raw: RawErrorBody = {};
  try {
    const text = await res.text();
    raw = (text.length > 0 ? JSON.parse(text) : {}) as RawErrorBody;
  } catch (_e) {
    // 無視: code/message は status からフォールバック生成
  }

  return {
    ok: false,
    error: {
      status: res.status,
      code: raw.error?.code ?? (res.status >= 500 ? 'INTERNAL_ERROR' : 'UNKNOWN'),
      message:
        raw.error?.message ??
        (res.status >= 500
          ? '時間を置いて再度お試しください'
          : '不明なエラーが発生しました'),
    },
  };
}

export function createApiClient(): ApiClient {
  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    delete: (path) => request('DELETE', path),
  };
}

// Use Case 層が Result<T, E> に変換する際の helper。
export function toResult<T>(api: ApiResult<T>): Result<{ status: number; value: T }, ApiError> {
  return api.ok ? { ok: true, value: { status: api.status, value: api.value } } : api;
}
