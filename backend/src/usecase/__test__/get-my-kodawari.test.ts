import { describe, it, expect } from 'vitest';
import { getMyKodawari } from '../get-my-kodawari';
import {
  InMemoryKodawariRepository,
  InMemoryUserRepository,
} from '../../infrastructure/in-memory-repositories';

describe('getMyKodawari', () => {
  it('returns kodawari when registered', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const user = await userRepo.create({ nickname: 'やまだ' });
    const created = await kodawariRepo.upsert({
      userId: user.id,
      frontText: 'コーヒーは深煎り',
      backText: '豆は産地で選ぶ',
    });

    const r = await getMyKodawari(
      { userRepo, kodawariRepo },
      { sessionToken: user.sessionToken },
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.kodawari).not.toBeNull();
      expect(r.kodawari?.id).toBe(created.id);
      expect(r.kodawari?.frontText).toBe('コーヒーは深煎り');
      expect(r.kodawari?.backText).toBe('豆は産地で選ぶ');
    }
  });

  it('returns kodawari = null when not registered', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const user = await userRepo.create({ nickname: 'やまだ' });

    const r = await getMyKodawari(
      { userRepo, kodawariRepo },
      { sessionToken: user.sessionToken },
    );
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.kodawari).toBeNull();
  });

  it('returns UNAUTHORIZED when sessionToken is missing', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const r = await getMyKodawari({ userRepo, kodawariRepo }, { sessionToken: undefined });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('UNAUTHORIZED');
  });

  it('returns UNAUTHORIZED when sessionToken does not match any user', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const r = await getMyKodawari(
      { userRepo, kodawariRepo },
      { sessionToken: 'no-such-token' },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('UNAUTHORIZED');
  });
});
