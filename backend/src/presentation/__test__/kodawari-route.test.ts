// Presentation 統合テスト for /api/kodawari/me 系 (Phase 4 / US2)。
// GET /api/kodawari (Phase 5 / US3) のテストは別ファイルか後続コミットで追加。

import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../../app';
import {
  InMemoryKodawariRepository,
  InMemoryUserRepository,
} from '../../infrastructure/in-memory-repositories';

type App = ReturnType<typeof createApp>;

async function registerAndGetToken(app: App, nickname = 'やまだ'): Promise<string> {
  const res = await app.request('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nickname }),
  });
  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) throw new Error('no set-cookie on register');
  const m = /session_token=([^;]+)/.exec(setCookie);
  if (!m || !m[1]) throw new Error('no session_token');
  return m[1];
}

function makeApp(): App {
  return createApp({
    userRepo: new InMemoryUserRepository(),
    kodawariRepo: new InMemoryKodawariRepository(),
  });
}

describe('GET /api/kodawari/me', () => {
  let app: App;
  beforeEach(() => {
    app = makeApp();
  });

  it('200 + kodawari: null when not registered', async () => {
    const token = await registerAndGetToken(app);
    const res = await app.request('/api/kodawari/me', {
      headers: { Cookie: `session_token=${token}` },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { kodawari: unknown };
    expect(body.kodawari).toBeNull();
  });

  it('200 + kodawari payload after PUT', async () => {
    const token = await registerAndGetToken(app);
    await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${token}` },
      body: JSON.stringify({ frontText: 'コーヒーは深煎り', backText: '豆は産地で選ぶ' }),
    });
    const res = await app.request('/api/kodawari/me', {
      headers: { Cookie: `session_token=${token}` },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      kodawari: { id: string; frontText: string; backText: string };
    };
    expect(body.kodawari.frontText).toBe('コーヒーは深煎り');
    expect(body.kodawari.backText).toBe('豆は産地で選ぶ');
  });

  it('401 when no cookie', async () => {
    const res = await app.request('/api/kodawari/me');
    expect(res.status).toBe(401);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe('UNAUTHORIZED');
  });

  it('response does not include userId / createdAt / updatedAt (SC-004)', async () => {
    const token = await registerAndGetToken(app);
    await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${token}` },
      body: JSON.stringify({ frontText: 'a', backText: 'b' }),
    });
    const res = await app.request('/api/kodawari/me', {
      headers: { Cookie: `session_token=${token}` },
    });
    const text = await res.text();
    expect(text).not.toMatch(/userId/);
    expect(text).not.toMatch(/createdAt/);
    expect(text).not.toMatch(/updatedAt/);
  });

  it('returns Cache-Control: no-store (FR-012)', async () => {
    const res = await app.request('/api/kodawari/me');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('does NOT return access-control-allow-origin (FR-015)', async () => {
    const res = await app.request('/api/kodawari/me');
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });
});

describe('PUT /api/kodawari/me', () => {
  let app: App;
  beforeEach(() => {
    app = makeApp();
  });

  it('201 on first PUT (new kodawari)', async () => {
    const token = await registerAndGetToken(app);
    const res = await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${token}` },
      body: JSON.stringify({ frontText: 'a', backText: 'b' }),
    });
    expect(res.status).toBe(201);
    const body = (await res.json()) as { kodawari: { id: string; frontText: string; backText: string } };
    expect(body.kodawari.frontText).toBe('a');
    expect(body.kodawari.backText).toBe('b');
  });

  it('200 on subsequent PUT (update existing)', async () => {
    const token = await registerAndGetToken(app);
    await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${token}` },
      body: JSON.stringify({ frontText: 'a', backText: 'b' }),
    });
    const res = await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${token}` },
      body: JSON.stringify({ frontText: 'c', backText: 'd' }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { kodawari: { frontText: string; backText: string } };
    expect(body.kodawari.frontText).toBe('c');
    expect(body.kodawari.backText).toBe('d');
  });

  it('400 on empty frontText', async () => {
    const token = await registerAndGetToken(app);
    const res = await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${token}` },
      body: JSON.stringify({ frontText: '', backText: 'b' }),
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('400 on missing backText field', async () => {
    const token = await registerAndGetToken(app);
    const res = await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${token}` },
      body: JSON.stringify({ frontText: 'a' }),
    });
    expect(res.status).toBe(400);
  });

  it('400 on backText over 100 graphemes', async () => {
    const token = await registerAndGetToken(app);
    const res = await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${token}` },
      body: JSON.stringify({ frontText: 'a', backText: 'あ'.repeat(101) }),
    });
    expect(res.status).toBe(400);
  });

  it('401 when no cookie', async () => {
    const res = await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ frontText: 'a', backText: 'b' }),
    });
    expect(res.status).toBe(401);
  });

  it('returns Cache-Control: no-store on success (FR-012)', async () => {
    const token = await registerAndGetToken(app);
    const res = await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${token}` },
      body: JSON.stringify({ frontText: 'a', backText: 'b' }),
    });
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});

describe('DELETE /api/kodawari/me', () => {
  let app: App;
  beforeEach(() => {
    app = makeApp();
  });

  it('204 on existing kodawari', async () => {
    const token = await registerAndGetToken(app);
    await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${token}` },
      body: JSON.stringify({ frontText: 'a', backText: 'b' }),
    });
    const res = await app.request('/api/kodawari/me', {
      method: 'DELETE',
      headers: { Cookie: `session_token=${token}` },
    });
    expect(res.status).toBe(204);
    const text = await res.text();
    expect(text).toBe('');

    // 再 GET で null になる
    const get = await app.request('/api/kodawari/me', {
      headers: { Cookie: `session_token=${token}` },
    });
    const body = (await get.json()) as { kodawari: unknown };
    expect(body.kodawari).toBeNull();
  });

  it('204 even when nothing to delete (FR-008 idempotency)', async () => {
    const token = await registerAndGetToken(app);
    const res = await app.request('/api/kodawari/me', {
      method: 'DELETE',
      headers: { Cookie: `session_token=${token}` },
    });
    expect(res.status).toBe(204);
  });

  it('401 when no cookie', async () => {
    const res = await app.request('/api/kodawari/me', { method: 'DELETE' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/kodawari', () => {
  let app: App;
  beforeEach(() => {
    app = makeApp();
  });

  it('200 + empty array + total=0 when nothing exists (no auth required)', async () => {
    const res = await app.request('/api/kodawari');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: unknown[]; total: number };
    expect(Array.isArray(body.items)).toBe(true);
    expect(body.items).toEqual([]);
    expect(body.total).toBe(0);
  });

  it('returns items with id/nickname/frontText/backText only + total (FR-010 / US2)', async () => {
    const token1 = await registerAndGetToken(app, 'やまだ');
    await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${token1}` },
      body: JSON.stringify({ frontText: 'コーヒー', backText: '深煎り' }),
    });
    // Cookie 無しでも閲覧できる
    const res = await app.request('/api/kodawari');
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      items: Array<Record<string, unknown>>;
      total: number;
    };
    expect(body.items.length).toBe(1);
    expect(body.total).toBe(1);
    const first = body.items[0];
    expect(first).toBeDefined();
    expect(Object.keys(first ?? {}).sort()).toEqual(['backText', 'frontText', 'id', 'nickname']);
  });

  it('honors limit query', async () => {
    // 2 users seed
    const t1 = await registerAndGetToken(app, 'a');
    await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${t1}` },
      body: JSON.stringify({ frontText: 'f1', backText: 'b1' }),
    });
    const t2 = await registerAndGetToken(app, 'b');
    await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${t2}` },
      body: JSON.stringify({ frontText: 'f2', backText: 'b2' }),
    });

    const res = await app.request('/api/kodawari?limit=1');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: unknown[]; total: number };
    expect(body.items.length).toBe(1);
    expect(body.total).toBe(2);
  });

  // 004-design-brushup US2: offset 拡張
  it('honors offset query (?offset=1&limit=1) and returns total=full count', async () => {
    const t1 = await registerAndGetToken(app, 'a');
    await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${t1}` },
      body: JSON.stringify({ frontText: 'f1', backText: 'b1' }),
    });
    const t2 = await registerAndGetToken(app, 'b');
    await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${t2}` },
      body: JSON.stringify({ frontText: 'f2', backText: 'b2' }),
    });

    const first = await app.request('/api/kodawari?offset=0&limit=1');
    const second = await app.request('/api/kodawari?offset=1&limit=1');
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    const b1 = (await first.json()) as { items: Array<{ id: string }>; total: number };
    const b2 = (await second.json()) as { items: Array<{ id: string }>; total: number };
    expect(b1.items.length).toBe(1);
    expect(b2.items.length).toBe(1);
    expect(b1.items[0]?.id).not.toBe(b2.items[0]?.id);
    expect(b1.total).toBe(2);
    expect(b2.total).toBe(2);
  });

  it('returns empty items + correct total when offset >= total', async () => {
    const t1 = await registerAndGetToken(app, 'only');
    await app.request('/api/kodawari/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `session_token=${t1}` },
      body: JSON.stringify({ frontText: 'f', backText: 'b' }),
    });
    const res = await app.request('/api/kodawari?offset=99&limit=10');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: unknown[]; total: number };
    expect(body.items).toEqual([]);
    expect(body.total).toBe(1);
  });

  it('clamps limit > 50 to 50 silently', async () => {
    const res = await app.request('/api/kodawari?limit=99999');
    expect(res.status).toBe(200);
  });

  it('400 on non-numeric limit', async () => {
    const res = await app.request('/api/kodawari?limit=abc');
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('400 on limit = 0', async () => {
    const res = await app.request('/api/kodawari?limit=0');
    expect(res.status).toBe(400);
  });

  it('400 on non-numeric offset (US2)', async () => {
    const res = await app.request('/api/kodawari?offset=abc');
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('400 on negative offset (US2)', async () => {
    const res = await app.request('/api/kodawari?offset=-1');
    expect(res.status).toBe(400);
  });

  it('returns Cache-Control: no-store (FR-012)', async () => {
    const res = await app.request('/api/kodawari');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('does NOT return access-control-allow-origin (FR-015)', async () => {
    const res = await app.request('/api/kodawari');
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });
});
