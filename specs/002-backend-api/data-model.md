# Data Model: バックエンド API

## 概要

2 テーブル構成。`users` がアプリの主体、`kodawari` が `users.id` を所有者として参照する 1:0..1 関係。

## ER

```
┌─────────────┐         0..1   ┌────────────────┐
│   users     │ 1 ───────────> │   kodawari     │
│             │                │  (user_id FK)  │
└─────────────┘                └────────────────┘
```

## Domain 値オブジェクト (永続化前のバリデーション)

### `Nickname`

- 入力: 任意の文字列
- 検証:
  - 空文字 / 空白のみは不可 (`trim()` 後に長さ 0 を拒否)
  - 拡張グラフェムクラスタで 1〜20 の範囲外を拒否（`Intl.Segmenter` で計測）
- 結果型: `{ ok: true; value: Nickname }` | `{ ok: false; code: 'VALIDATION_ERROR'; message: string }`

### `KodawariText`

- 入力: 任意の文字列
- 検証:
  - 空文字 / 空白のみは不可 (`trim()` 後に長さ 0 を拒否)
  - 拡張グラフェムクラスタで 1〜100 の範囲外を拒否
- 結果型: 同上

## Entities

### `User` (型のみ。永続化形は `users` テーブル参照)

| field          | type                | constraints                            | notes |
|----------------|---------------------|----------------------------------------|-------|
| `id`           | string (UUID v4)    | PK、非 null                             | `crypto.randomUUID()` |
| `nickname`     | string (`Nickname`) | 非 null、1〜20 grapheme                | 一意性なし |
| `sessionToken` | string (UUID v4)    | 非 null、**UNIQUE**                     | `crypto.randomUUID()`、Cookie 値と同一 |
| `createdAt`    | string (ISO 8601)   | 非 null、UTC、ミリ秒精度                  | サーバ側で生成 |

ライフサイクル:
1. `POST /api/users` で生成、即セッショントークン発行
2. 「自分のこだわり削除」操作によっても `User` は残る (削除は `Kodawari` のみ)
3. 利用者削除フローは本仕様の対象外

### `Kodawari` (型のみ。永続化形は `kodawari` テーブル参照)

| field        | type                    | constraints                  | notes |
|--------------|-------------------------|------------------------------|-------|
| `id`         | string (UUID v4)        | PK、非 null                   | `crypto.randomUUID()` |
| `userId`     | string (UUID v4)        | **UNIQUE**、FK → `users.id`  | 1 ユーザー 1 件を保証 |
| `frontText`  | string (`KodawariText`) | 非 null、1〜100 grapheme     | 表のこだわり |
| `backText`   | string (`KodawariText`) | 非 null、1〜100 grapheme     | 裏のこだわり |
| `createdAt`  | string (ISO 8601)       | 非 null                        | サーバ側で生成 |
| `updatedAt`  | string (ISO 8601)       | 非 null                        | upsert 時に更新 |

ライフサイクル:
1. `PUT /api/kodawari/me` で upsert (新規 / 上書き)。`userId` は UNIQUE 制約により常に 0 または 1 件
2. `DELETE /api/kodawari/me` で物理削除
3. 状態遷移: 未登録 ⇄ 登録済み (削除した後の再 PUT は新規作成と等価)

## SQL スキーマ (`backend/migrations/0001_initial.sql`)

```sql
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY NOT NULL,
  nickname      TEXT NOT NULL,
  session_token TEXT NOT NULL UNIQUE,
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS users_session_token_idx ON users(session_token);

CREATE TABLE IF NOT EXISTS kodawari (
  id          TEXT PRIMARY KEY NOT NULL,
  user_id     TEXT NOT NULL UNIQUE,
  front_text  TEXT NOT NULL,
  back_text   TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS kodawari_user_id_idx ON kodawari(user_id);
```

設計上のポイント:

- `users.session_token` に UNIQUE を付け、Cookie 検索を O(1) に。
- `kodawari.user_id` に UNIQUE を付け、「1 ユーザー 1 件」をデータベース層で強制 (FR-006 / FR-016)。
  Use Case 層の `upsertMyKodawari` は `ON CONFLICT(user_id) DO UPDATE` 相当のロジック (実装としては
  「先に SELECT → 無ければ INSERT / あれば UPDATE」または D1 の `INSERT ... ON CONFLICT(user_id) DO UPDATE SET ...`) を用いる。
- `created_at` / `updated_at` は ISO 8601 文字列で保存。D1 は datetime 型を持たないため `TEXT` で
  統一。Use Case 層では `new Date().toISOString()` を使用。

## リポジトリ interface (`backend/src/domain/repositories.ts`)

Domain 層が定義し、Use Case 層が受け取り、Infrastructure 層が実装する。

```typescript
export interface UserRepository {
  create(input: { nickname: string }): Promise<{ id: string; sessionToken: string; createdAt: string }>;
  findBySessionToken(token: string): Promise<{ id: string; nickname: string } | null>;
}

export interface KodawariRepository {
  findByUserId(userId: string): Promise<Kodawari | null>;
  upsert(input: {
    userId: string;
    frontText: string;
    backText: string;
  }): Promise<Kodawari>;
  deleteByUserId(userId: string): Promise<{ deleted: boolean }>;
  listRandom(limit: number): Promise<Array<Kodawari & { nickname: string }>>;
}
```

interface に紐づく実装:
- 本番: `D1UserRepository` / `D1KodawariRepository` (Infrastructure 層、D1 prepared statement を使用)
- テスト: `InMemoryUserRepository` / `InMemoryKodawariRepository` (Infrastructure 層、`Map<id, T>` で実装。Presentation テストと Use Case 単体テストで共用)

## 状態遷移と不変条件

- すべての書き込み Use Case (`registerUser`, `upsertMyKodawari`, `deleteMyKodawari`) は idempotent ではないが、
  `upsertMyKodawari` は同じ入力を 2 回送ると 2 回目以降の `updatedAt` のみ進む。
- `deleteMyKodawari` は対象が無い場合でも成功扱い (FR-008 の冪等性)。
- `User` を生成しても `Kodawari` は自動生成されない (`Kodawari` の存在は常にユーザーの能動操作の結果)。
