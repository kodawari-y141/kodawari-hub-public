// D1 上の users テーブルに対する UserRepository 実装。
// 本ファイルは Constitution II の Test-First 対象外 (research R7)。
// 動作は quickstart.md の curl スモークで検証する。

import type { UserRepository } from '../domain/repositories';
import { generateSessionToken, generateUserId } from './id';

export class D1UserRepository implements UserRepository {
  constructor(private readonly db: D1Database) {}

  async create({ nickname }: { nickname: string }): Promise<{
    id: string;
    sessionToken: string;
    createdAt: string;
  }> {
    const id = generateUserId();
    const sessionToken = generateSessionToken();
    const createdAt = new Date().toISOString();
    await this.db
      .prepare(
        'INSERT INTO users (id, nickname, session_token, created_at) VALUES (?, ?, ?, ?)',
      )
      .bind(id, nickname, sessionToken, createdAt)
      .run();
    return { id, sessionToken, createdAt };
  }

  async findBySessionToken(
    token: string,
  ): Promise<{ id: string; nickname: string } | null> {
    const row = await this.db
      .prepare('SELECT id, nickname FROM users WHERE session_token = ? LIMIT 1')
      .bind(token)
      .first<{ id: string; nickname: string }>();
    return row ?? null;
  }
}
