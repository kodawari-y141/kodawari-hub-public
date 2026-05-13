// テスト用 fake リポジトリ。Use Case 単体テスト / Presentation 統合テストの両方から利用する。
// 仕様は data-model.md のリポジトリ interface に厳密に従う。
//
// ID と日時は本実装と同じく Web Crypto / Date で生成するため、決定論的テストが必要な場合は
// `vi.useFakeTimers()` 等でテスト側から差し込むこと。

import type { Kodawari } from '../domain/kodawari';
import type {
  KodawariListItem,
  KodawariListPage,
  KodawariRepository,
  UserRepository,
} from '../domain/repositories';
import { generateKodawariId, generateSessionToken, generateUserId } from './id';

interface InternalUser {
  id: string;
  nickname: string;
  sessionToken: string;
  createdAt: string;
}

export class InMemoryUserRepository implements UserRepository {
  private readonly byId = new Map<string, InternalUser>();
  private readonly byToken = new Map<string, InternalUser>();

  async create({ nickname }: { nickname: string }): Promise<{
    id: string;
    sessionToken: string;
    createdAt: string;
  }> {
    const id = generateUserId();
    const sessionToken = generateSessionToken();
    const createdAt = new Date().toISOString();
    const user: InternalUser = { id, nickname, sessionToken, createdAt };
    this.byId.set(id, user);
    this.byToken.set(sessionToken, user);
    return { id, sessionToken, createdAt };
  }

  async findBySessionToken(token: string): Promise<{ id: string; nickname: string } | null> {
    const u = this.byToken.get(token);
    return u ? { id: u.id, nickname: u.nickname } : null;
  }
}

export class InMemoryKodawariRepository implements KodawariRepository {
  // userId をキーとして 1 件のみ保持 (user_id UNIQUE 制約をデータ構造で表現)
  private readonly byUserId = new Map<string, Kodawari>();
  // 公開一覧で nickname を付ける必要があるため、別途 userId → nickname のマップを参照する。
  // テスト時は登録時に手で `nicknames.set(userId, nickname)` を呼ぶ運用とする。
  public readonly nicknames = new Map<string, string>();
  // 同一ミリ秒で複数件登録された場合の tie-breaker。
  // 本番（D1）は ORDER BY created_at DESC, id DESC で安定するが、
  // テスト fake では UUID v4 が辞書順で予測不能なので登録順を別途記録する。
  private insertionCounter = 0;
  private readonly insertionOrder = new Map<string, number>();

  async findByUserId(userId: string): Promise<Kodawari | null> {
    return this.byUserId.get(userId) ?? null;
  }

  async upsert(input: {
    userId: string;
    frontText: string;
    backText: string;
  }): Promise<Kodawari> {
    const existing = this.byUserId.get(input.userId);
    const now = new Date().toISOString();
    const kodawari: Kodawari = existing
      ? { ...existing, frontText: input.frontText, backText: input.backText, updatedAt: now }
      : {
          id: generateKodawariId(),
          userId: input.userId,
          frontText: input.frontText,
          backText: input.backText,
          createdAt: now,
          updatedAt: now,
        };
    this.byUserId.set(input.userId, kodawari);
    if (!existing) {
      this.insertionCounter += 1;
      this.insertionOrder.set(kodawari.id, this.insertionCounter);
    }
    return kodawari;
  }

  async deleteByUserId(userId: string): Promise<{ deleted: boolean }> {
    const existing = this.byUserId.get(userId);
    this.byUserId.delete(userId);
    if (existing) this.insertionOrder.delete(existing.id);
    return { deleted: existing !== undefined };
  }

  // 004-design-brushup US2 (data-model.md §2 / research R1):
  // createdAt DESC, id (insertionOrder) DESC で安定した順序を返す。
  async list(input: { offset: number; limit: number }): Promise<KodawariListPage> {
    const all = Array.from(this.byUserId.values());
    // 並び順: createdAt DESC を主、insertionOrder DESC を tie-breaker（D1 の id DESC を模す）
    all.sort((a, b) => {
      if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
      const oa = this.insertionOrder.get(a.id) ?? 0;
      const ob = this.insertionOrder.get(b.id) ?? 0;
      return ob - oa;
    });
    const items: KodawariListItem[] = all
      .slice(input.offset, input.offset + input.limit)
      .map((k) => ({
        id: k.id,
        nickname: this.nicknames.get(k.userId) ?? '',
        frontText: k.frontText,
        backText: k.backText,
      }));
    return { items, total: all.length };
  }
}
