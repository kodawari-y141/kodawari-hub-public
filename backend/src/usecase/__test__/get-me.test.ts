import { describe, it, expect } from 'vitest';
import { getMe } from '../get-me';
import { InMemoryUserRepository } from '../../infrastructure/in-memory-repositories';

describe('getMe', () => {
  it('returns the user when session token is valid', async () => {
    const userRepo = new InMemoryUserRepository();
    const created = await userRepo.create({ nickname: 'やまだ' });
    const r = await getMe({ userRepo }, { sessionToken: created.sessionToken });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.user.id).toBe(created.id);
      expect(r.user.nickname).toBe('やまだ');
    }
  });

  it('returns UNAUTHORIZED when sessionToken is undefined', async () => {
    const userRepo = new InMemoryUserRepository();
    const r = await getMe({ userRepo }, { sessionToken: undefined });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('UNAUTHORIZED');
  });

  it('returns UNAUTHORIZED when sessionToken does not match any user', async () => {
    const userRepo = new InMemoryUserRepository();
    await userRepo.create({ nickname: 'やまだ' });
    const r = await getMe({ userRepo }, { sessionToken: 'no-such-token' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('UNAUTHORIZED');
  });

  it('returns UNAUTHORIZED when sessionToken is empty string', async () => {
    const userRepo = new InMemoryUserRepository();
    const r = await getMe({ userRepo }, { sessionToken: '' });
    expect(r.ok).toBe(false);
  });
});
