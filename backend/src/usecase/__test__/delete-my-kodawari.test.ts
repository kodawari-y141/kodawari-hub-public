import { describe, it, expect } from 'vitest';
import { deleteMyKodawari } from '../delete-my-kodawari';
import {
  InMemoryKodawariRepository,
  InMemoryUserRepository,
} from '../../infrastructure/in-memory-repositories';

describe('deleteMyKodawari', () => {
  it('deletes existing kodawari', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const user = await userRepo.create({ nickname: 'やまだ' });
    await kodawariRepo.upsert({
      userId: user.id,
      frontText: 'a',
      backText: 'b',
    });

    const r = await deleteMyKodawari(
      { userRepo, kodawariRepo },
      { sessionToken: user.sessionToken },
    );
    expect(r.ok).toBe(true);

    // 削除後は findByUserId が null
    const after = await kodawariRepo.findByUserId(user.id);
    expect(after).toBeNull();
  });

  it('returns success when nothing to delete (FR-008 idempotency)', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const user = await userRepo.create({ nickname: 'やまだ' });

    const r = await deleteMyKodawari(
      { userRepo, kodawariRepo },
      { sessionToken: user.sessionToken },
    );
    expect(r.ok).toBe(true);
  });

  it('returns UNAUTHORIZED when sessionToken is missing', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const r = await deleteMyKodawari(
      { userRepo, kodawariRepo },
      { sessionToken: undefined },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('UNAUTHORIZED');
  });

  it('returns UNAUTHORIZED when sessionToken does not match', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const r = await deleteMyKodawari(
      { userRepo, kodawariRepo },
      { sessionToken: 'unknown' },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('UNAUTHORIZED');
  });
});
