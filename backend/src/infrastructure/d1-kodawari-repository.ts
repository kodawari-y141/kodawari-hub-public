// D1 上の kodawari テーブルに対する KodawariRepository 実装。
// research R7: 本ファイルは Vitest 対象外。動作は wrangler dev 上の curl スモークで検証する。
// upsert は SQLite の `INSERT ... ON CONFLICT(user_id) DO UPDATE ... RETURNING ...` で 1 トランザクション化。

import type { Kodawari } from '../domain/kodawari';
import type {
  KodawariListItem,
  KodawariListPage,
  KodawariRepository,
} from '../domain/repositories';
import { generateKodawariId } from './id';

interface Row {
  id: string;
  userId: string;
  frontText: string;
  backText: string;
  createdAt: string;
  updatedAt: string;
}

export class D1KodawariRepository implements KodawariRepository {
  constructor(private readonly db: D1Database) {}

  async findByUserId(userId: string): Promise<Kodawari | null> {
    const row = await this.db
      .prepare(
        `SELECT id, user_id AS userId, front_text AS frontText, back_text AS backText,
                created_at AS createdAt, updated_at AS updatedAt
           FROM kodawari WHERE user_id = ? LIMIT 1`,
      )
      .bind(userId)
      .first<Row>();
    return row ?? null;
  }

  async upsert(input: {
    userId: string;
    frontText: string;
    backText: string;
  }): Promise<Kodawari> {
    const id = generateKodawariId();
    const now = new Date().toISOString();
    const row = await this.db
      .prepare(
        `INSERT INTO kodawari (id, user_id, front_text, back_text, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           front_text = excluded.front_text,
           back_text = excluded.back_text,
           updated_at = excluded.updated_at
         RETURNING id, user_id AS userId, front_text AS frontText, back_text AS backText,
                   created_at AS createdAt, updated_at AS updatedAt`,
      )
      .bind(id, input.userId, input.frontText, input.backText, now, now)
      .first<Row>();
    if (!row) {
      throw new Error('upsert returned no row');
    }
    return row;
  }

  async deleteByUserId(userId: string): Promise<{ deleted: boolean }> {
    const result = await this.db
      .prepare('DELETE FROM kodawari WHERE user_id = ?')
      .bind(userId)
      .run();
    return { deleted: (result.meta.changes ?? 0) > 0 };
  }

  // 004-design-brushup US2 (research R1 / data-model.md §2):
  // 公開一覧はオフセット + リミット方式のページネーションへ移行。
  // 並び順は created_at DESC, id DESC の決定的順序にしてオフセット型ページネーションを成立させる。
  async list(input: { offset: number; limit: number }): Promise<KodawariListPage> {
    // items と total を並列取得（D1 では 2 つの prepared statement を Promise.all で発行可）。
    const [itemsResult, totalResult] = await Promise.all([
      this.db
        .prepare(
          `SELECT k.id AS id, u.nickname AS nickname,
                  k.front_text AS frontText, k.back_text AS backText
             FROM kodawari k
             JOIN users u ON u.id = k.user_id
             ORDER BY k.created_at DESC, k.id DESC
             LIMIT ? OFFSET ?`,
        )
        .bind(input.limit, input.offset)
        .all<KodawariListItem>(),
      this.db
        .prepare('SELECT COUNT(*) AS total FROM kodawari')
        .first<{ total: number }>(),
    ]);
    return {
      items: itemsResult.results,
      total: totalResult?.total ?? 0,
    };
  }
}
