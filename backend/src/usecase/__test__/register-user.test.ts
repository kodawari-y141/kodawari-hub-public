import { describe, it, expect, vi } from 'vitest';
import { registerUser } from '../register-user';
import { InMemoryUserRepository } from '../../infrastructure/in-memory-repositories';

describe('registerUser', () => {
  it('creates a user and returns session token (happy path)', async () => {
    const userRepo = new InMemoryUserRepository();
    const r = await registerUser(
      { userRepo },
      { nickname: 'やまだ', existingSessionToken: undefined },
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.user.nickname).toBe('やまだ');
      expect(r.sessionToken).toBeTruthy();
      expect(typeof r.sessionToken).toBe('string');
      expect(r.user.id).toBeTruthy();
    }
  });

  it('rejects empty nickname with VALIDATION_ERROR', async () => {
    const userRepo = new InMemoryUserRepository();
    const r = await registerUser({ userRepo }, { nickname: '', existingSessionToken: undefined });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('VALIDATION_ERROR');
  });

  it('rejects nickname over 20 graphemes with VALIDATION_ERROR', async () => {
    const userRepo = new InMemoryUserRepository();
    const r = await registerUser(
      { userRepo },
      { nickname: 'あ'.repeat(21), existingSessionToken: undefined },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('VALIDATION_ERROR');
  });

  it('rejects when existing session is valid (SESSION_ALREADY_EXISTS)', async () => {
    const userRepo = new InMemoryUserRepository();
    const first = await registerUser(
      { userRepo },
      { nickname: 'やまだ', existingSessionToken: undefined },
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const r = await registerUser(
      { userRepo },
      { nickname: 'べつめい', existingSessionToken: first.sessionToken },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('SESSION_ALREADY_EXISTS');
  });

  it('accepts when stale cookie token does not correspond to any user', async () => {
    const userRepo = new InMemoryUserRepository();
    const r = await registerUser(
      { userRepo },
      { nickname: 'やまだ', existingSessionToken: 'stale-token-not-in-db' },
    );
    expect(r.ok).toBe(true);
  });

  it('does not call userRepo.create when validation fails (SC-005)', async () => {
    const userRepo = new InMemoryUserRepository();
    const createSpy = vi.spyOn(userRepo, 'create');
    await registerUser({ userRepo }, { nickname: '', existingSessionToken: undefined });
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('does not call userRepo.create when session conflict (SC-005)', async () => {
    const userRepo = new InMemoryUserRepository();
    const first = await registerUser(
      { userRepo },
      { nickname: 'やまだ', existingSessionToken: undefined },
    );
    if (!first.ok) return;
    const createSpy = vi.spyOn(userRepo, 'create');
    await registerUser(
      { userRepo },
      { nickname: 'べつめい', existingSessionToken: first.sessionToken },
    );
    expect(createSpy).not.toHaveBeenCalled();
  });
});
