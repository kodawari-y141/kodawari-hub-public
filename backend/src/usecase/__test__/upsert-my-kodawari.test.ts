import { describe, it, expect, vi } from 'vitest';
import { upsertMyKodawari } from '../upsert-my-kodawari';
import {
  InMemoryKodawariRepository,
  InMemoryUserRepository,
} from '../../infrastructure/in-memory-repositories';

describe('upsertMyKodawari', () => {
  it('creates a new kodawari on first call', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const user = await userRepo.create({ nickname: 'やまだ' });

    const r = await upsertMyKodawari(
      { userRepo, kodawariRepo },
      {
        sessionToken: user.sessionToken,
        frontText: 'コーヒーは深煎り',
        backText: '豆は産地で選ぶ',
      },
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.created).toBe(true);
      expect(r.kodawari.frontText).toBe('コーヒーは深煎り');
      expect(r.kodawari.backText).toBe('豆は産地で選ぶ');
      expect(r.kodawari.userId).toBe(user.id);
    }
  });

  it('updates existing kodawari (created=false) and preserves id', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const user = await userRepo.create({ nickname: 'やまだ' });

    const first = await upsertMyKodawari(
      { userRepo, kodawariRepo },
      {
        sessionToken: user.sessionToken,
        frontText: 'コーヒーは深煎り',
        backText: '豆は産地で選ぶ',
      },
    );
    if (!first.ok) throw new Error('first upsert failed');

    const second = await upsertMyKodawari(
      { userRepo, kodawariRepo },
      {
        sessionToken: user.sessionToken,
        frontText: '紅茶も好き',
        backText: 'ストレート派',
      },
    );
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.created).toBe(false);
      expect(second.kodawari.id).toBe(first.kodawari.id);
      expect(second.kodawari.frontText).toBe('紅茶も好き');
      expect(second.kodawari.backText).toBe('ストレート派');
    }
  });

  it('returns VALIDATION_ERROR for empty frontText', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const user = await userRepo.create({ nickname: 'やまだ' });

    const r = await upsertMyKodawari(
      { userRepo, kodawariRepo },
      { sessionToken: user.sessionToken, frontText: '', backText: 'ok' },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('VALIDATION_ERROR');
  });

  it('returns VALIDATION_ERROR for backText over 100 graphemes', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const user = await userRepo.create({ nickname: 'やまだ' });

    const r = await upsertMyKodawari(
      { userRepo, kodawariRepo },
      { sessionToken: user.sessionToken, frontText: 'ok', backText: 'あ'.repeat(101) },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('VALIDATION_ERROR');
  });

  it('returns UNAUTHORIZED when sessionToken is missing', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const r = await upsertMyKodawari(
      { userRepo, kodawariRepo },
      { sessionToken: undefined, frontText: 'a', backText: 'b' },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('UNAUTHORIZED');
  });

  it('returns UNAUTHORIZED when sessionToken does not match', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const r = await upsertMyKodawari(
      { userRepo, kodawariRepo },
      { sessionToken: 'bogus', frontText: 'a', backText: 'b' },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('UNAUTHORIZED');
  });

  it('does not call kodawariRepo.upsert on validation failure (SC-005)', async () => {
    const userRepo = new InMemoryUserRepository();
    const kodawariRepo = new InMemoryKodawariRepository();
    const user = await userRepo.create({ nickname: 'やまだ' });
    const spy = vi.spyOn(kodawariRepo, 'upsert');
    await upsertMyKodawari(
      { userRepo, kodawariRepo },
      { sessionToken: user.sessionToken, frontText: '', backText: 'ok' },
    );
    expect(spy).not.toHaveBeenCalled();
  });
});
