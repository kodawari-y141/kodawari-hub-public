// Presentation 層 (Hono) の app.request() ベース統合テスト。
// fake repository を createApp に直接注入し、HTTP リクエスト/レスポンスのレベルで挙動を検証する。
// 検証範囲: contracts/api-users.md の全シナリオ + FR-012 (Cache-Control) + FR-015 (CORS 不出力)
// + SC-004 (機微情報非漏洩)。

import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../app';
import {
  InMemoryKodawariRepository,
  InMemoryUserRepository,
} from '../../infrastructure/in-memory-repositories';

function makeApp(): { app: ReturnType<typeof createApp>; userRepo: InMemoryUserRepository } {
  const userRepo = new InMemoryUserRepository();
  const kodawariRepo = new InMemoryKodawariRepository();
  const app = createApp({ userRepo, kodawariRepo });
  return { app, userRepo };
}

function extractSessionToken(setCookie: string | null): string {
  if (!setCookie) throw new Error('no Set-Cookie header');
  const m = /session_token=([^;]+)/.exec(setCookie);
  if (!m || !m[1]) throw new Error(`session_token not found in: ${setCookie}`);
  return m[1];
}

describe('POST /api/users', () => {
  let app: ReturnType<typeof createApp>;
  beforeEach(() => {
    ({ app } = makeApp());
  });

  it('201 + Set-Cookie + body on success', async () => {
    const res = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'やまだ' }),
    });
    expect(res.status).toBe(201);
    const setCookie = res.headers.get('set-cookie');
    expect(setCookie).toMatch(/session_token=[^;]+/);
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/Secure/i);
    expect(setCookie).toMatch(/SameSite=Strict/i);
    expect(setCookie).toMatch(/Max-Age=31536000/);
    expect(setCookie).toMatch(/Path=\//);
    const body = (await res.json()) as { user: { id: string; nickname: string } };
    expect(body.user.nickname).toBe('やまだ');
    expect(body.user.id).toBeTruthy();
  });

  it('400 on empty nickname (FR-013 format)', async () => {
    const res = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: '' }),
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.message).toBeTruthy();
  });

  it('400 on missing nickname field', async () => {
    const res = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(400);
  });

  it('400 on malformed JSON body', async () => {
    const res = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not json',
    });
    expect(res.status).toBe(400);
  });

  it('409 when existing session is valid (SESSION_ALREADY_EXISTS)', async () => {
    // 先に 1 件登録して Cookie を得る
    const first = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'やまだ' }),
    });
    const token = extractSessionToken(first.headers.get('set-cookie'));

    const res = await app.request('/api/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `session_token=${token}`,
      },
      body: JSON.stringify({ nickname: 'べつめい' }),
    });
    expect(res.status).toBe(409);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe('SESSION_ALREADY_EXISTS');
  });

  it('returns Cache-Control: no-store on success (FR-012)', async () => {
    const res = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'やまだ' }),
    });
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('does NOT return access-control-allow-origin (FR-015)', async () => {
    const res = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'やまだ' }),
    });
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('409 body does not leak sensitive fields (SC-004)', async () => {
    const first = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'やまだ' }),
    });
    const token = extractSessionToken(first.headers.get('set-cookie'));

    const res = await app.request('/api/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `session_token=${token}`,
      },
      body: JSON.stringify({ nickname: 'べつめい' }),
    });
    const text = await res.text();
    expect(text).not.toMatch(/sessionToken/);
    expect(text).not.toMatch(/session_token/);
    expect(text).not.toMatch(/createdAt/);
  });
});

describe('GET /api/users/me', () => {
  let app: ReturnType<typeof createApp>;
  beforeEach(() => {
    ({ app } = makeApp());
  });

  it('200 + user when session is valid', async () => {
    const reg = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'やまだ' }),
    });
    const token = extractSessionToken(reg.headers.get('set-cookie'));

    const res = await app.request('/api/users/me', {
      headers: { Cookie: `session_token=${token}` },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { user: { id: string; nickname: string } };
    expect(body.user.nickname).toBe('やまだ');
    expect(body.user.id).toBeTruthy();
  });

  it('401 when no cookie (FR-013 format)', async () => {
    const res = await app.request('/api/users/me');
    expect(res.status).toBe(401);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe('UNAUTHORIZED');
  });

  it('401 when cookie does not match any user', async () => {
    const res = await app.request('/api/users/me', {
      headers: { Cookie: 'session_token=stale-token' },
    });
    expect(res.status).toBe(401);
  });

  it('401 body does not leak sensitive fields (SC-004)', async () => {
    const res = await app.request('/api/users/me');
    const text = await res.text();
    expect(text).not.toMatch(/sessionToken/);
    expect(text).not.toMatch(/session_token/);
    expect(text).not.toMatch(/createdAt/);
    expect(text).not.toMatch(/userId/);
  });

  it('returns Cache-Control: no-store (FR-012)', async () => {
    const reg = await app.request('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: 'やまだ' }),
    });
    const token = extractSessionToken(reg.headers.get('set-cookie'));
    const res = await app.request('/api/users/me', {
      headers: { Cookie: `session_token=${token}` },
    });
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('does NOT return access-control-allow-origin (FR-015)', async () => {
    const res = await app.request('/api/users/me');
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });
});
