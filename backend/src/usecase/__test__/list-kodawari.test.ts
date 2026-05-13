// 004-design-brushup US2 拡張:
// - offset 引数追加 (data-model.md §3)
// - レスポンスに total 追加
// - 並び順は createdAt DESC, id DESC で決定的 (research R1)
import { describe, it, expect } from 'vitest';
import { listKodawari } from '../list-kodawari';
import { InMemoryKodawariRepository } from '../../infrastructure/in-memory-repositories';

async function seed(
  repo: InMemoryKodawariRepository,
  n: number,
): Promise<void> {
  for (let i = 0; i < n; i += 1) {
    const userId = `user-${i}`;
    repo.nicknames.set(userId, `nick-${i}`);
    await repo.upsert({
      userId,
      frontText: `front-${i}`,
      backText: `back-${i}`,
    });
  }
}

describe('listKodawari', () => {
  it('returns up to 50 items by default (no limit)', async () => {
    const repo = new InMemoryKodawariRepository();
    await seed(repo, 3);
    const r = await listKodawari(
      { kodawariRepo: repo },
      { offset: undefined, limit: undefined },
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.items.length).toBe(3);
      expect(r.total).toBe(3);
      const first = r.items[0];
      expect(first?.nickname).toMatch(/^nick-/);
      expect(first?.frontText).toMatch(/^front-/);
      expect(first?.backText).toMatch(/^back-/);
      expect(first?.id).toBeTruthy();
    }
  });

  it('clamps limit > 50 to 50', async () => {
    const repo = new InMemoryKodawariRepository();
    await seed(repo, 60);
    const r = await listKodawari(
      { kodawariRepo: repo },
      { offset: undefined, limit: 100 },
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.items.length).toBe(50);
      expect(r.total).toBe(60);
    }
  });

  it('honors limit when within 1..50', async () => {
    const repo = new InMemoryKodawariRepository();
    await seed(repo, 20);
    const r = await listKodawari(
      { kodawariRepo: repo },
      { offset: undefined, limit: 5 },
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.items.length).toBe(5);
      expect(r.total).toBe(20);
    }
  });

  it('returns empty array (total=0) when no kodawari exist', async () => {
    const repo = new InMemoryKodawariRepository();
    const r = await listKodawari(
      { kodawariRepo: repo },
      { offset: undefined, limit: undefined },
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.items).toEqual([]);
      expect(r.total).toBe(0);
    }
  });

  it('returns VALIDATION_ERROR for non-numeric limit', async () => {
    const repo = new InMemoryKodawariRepository();
    const r = await listKodawari(
      { kodawariRepo: repo },
      { offset: undefined, limit: 'abc' },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('VALIDATION_ERROR');
  });

  it('returns VALIDATION_ERROR for limit = 0', async () => {
    const repo = new InMemoryKodawariRepository();
    const r = await listKodawari(
      { kodawariRepo: repo },
      { offset: undefined, limit: 0 },
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('VALIDATION_ERROR');
  });

  it('returns VALIDATION_ERROR for negative limit', async () => {
    const repo = new InMemoryKodawariRepository();
    const r = await listKodawari(
      { kodawariRepo: repo },
      { offset: undefined, limit: -1 },
    );
    expect(r.ok).toBe(false);
  });

  it('returns VALIDATION_ERROR for NaN limit', async () => {
    const repo = new InMemoryKodawariRepository();
    const r = await listKodawari(
      { kodawariRepo: repo },
      { offset: undefined, limit: Number.NaN },
    );
    expect(r.ok).toBe(false);
  });

  it('does not include userId / createdAt / updatedAt in items (FR-010 type-level)', async () => {
    const repo = new InMemoryKodawariRepository();
    await seed(repo, 1);
    const r = await listKodawari(
      { kodawariRepo: repo },
      { offset: undefined, limit: undefined },
    );
    if (!r.ok) throw new Error('listKodawari failed');
    const item = r.items[0];
    expect(item).toBeDefined();
    expect(Object.keys(item ?? {}).sort()).toEqual(['backText', 'frontText', 'id', 'nickname']);
  });

  // 004-design-brushup US2 追加分: offset (data-model.md §3)
  describe('offset (US2)', () => {
    it('treats offset=undefined as 0', async () => {
      const repo = new InMemoryKodawariRepository();
      await seed(repo, 5);
      const r = await listKodawari(
        { kodawariRepo: repo },
        { offset: undefined, limit: 50 },
      );
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.items.length).toBe(5);
    });

    it('skips the first N items when offset=N', async () => {
      const repo = new InMemoryKodawariRepository();
      await seed(repo, 20);
      const first = await listKodawari(
        { kodawariRepo: repo },
        { offset: 0, limit: 10 },
      );
      const second = await listKodawari(
        { kodawariRepo: repo },
        { offset: 10, limit: 10 },
      );
      expect(first.ok && second.ok).toBe(true);
      if (first.ok && second.ok) {
        // 重複しない（offset 進行によりページが進む）
        const ids1 = first.items.map((i) => i.id);
        const ids2 = second.items.map((i) => i.id);
        for (const id of ids2) expect(ids1).not.toContain(id);
        // 合算で 20 件
        expect(ids1.length + ids2.length).toBe(20);
      }
    });

    it('returns empty items but correct total when offset > total', async () => {
      const repo = new InMemoryKodawariRepository();
      await seed(repo, 5);
      const r = await listKodawari(
        { kodawariRepo: repo },
        { offset: 999, limit: 10 },
      );
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(r.items).toEqual([]);
        expect(r.total).toBe(5);
      }
    });

    it('returns VALIDATION_ERROR for non-numeric offset', async () => {
      const repo = new InMemoryKodawariRepository();
      const r = await listKodawari(
        { kodawariRepo: repo },
        { offset: 'abc', limit: undefined },
      );
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.code).toBe('VALIDATION_ERROR');
    });

    it('returns VALIDATION_ERROR for negative offset', async () => {
      const repo = new InMemoryKodawariRepository();
      const r = await listKodawari(
        { kodawariRepo: repo },
        { offset: -1, limit: undefined },
      );
      expect(r.ok).toBe(false);
    });

    it('returns VALIDATION_ERROR for NaN offset', async () => {
      const repo = new InMemoryKodawariRepository();
      const r = await listKodawari(
        { kodawariRepo: repo },
        { offset: Number.NaN, limit: undefined },
      );
      expect(r.ok).toBe(false);
    });

    it('floors fractional offset (Math.floor)', async () => {
      const repo = new InMemoryKodawariRepository();
      await seed(repo, 5);
      const r = await listKodawari(
        { kodawariRepo: repo },
        { offset: 2.9, limit: 10 },
      );
      expect(r.ok).toBe(true);
      // offset=2 として 3 件残るはず
      if (r.ok) expect(r.items.length).toBe(3);
    });
  });

  // research R1: 並び順が呼び出し間で安定（決定的順序）
  describe('stable ordering (R1)', () => {
    it('returns same id sequence on two consecutive calls', async () => {
      const repo = new InMemoryKodawariRepository();
      await seed(repo, 10);
      const r1 = await listKodawari(
        { kodawariRepo: repo },
        { offset: 0, limit: 10 },
      );
      const r2 = await listKodawari(
        { kodawariRepo: repo },
        { offset: 0, limit: 10 },
      );
      expect(r1.ok && r2.ok).toBe(true);
      if (r1.ok && r2.ok) {
        const ids1 = r1.items.map((i) => i.id);
        const ids2 = r2.items.map((i) => i.id);
        expect(ids1).toEqual(ids2);
      }
    });
  });
});
