# Phase 1 Data Model Delta: フロントエンドデザインブラッシュアップ

**Branch**: `004-design-brushup` | **Date**: 2026-05-13

本フィーチャーは DB スキーマを変更しない。エンティティの定義は `idea/data-model.md` および既存の `backend/src/domain/` を踏襲する。
**差分があるのは Use Case / Repository / API 層の入出力契約のみ**で、それを以下に明文化する。

---

## 0. 不変領域

| 領域 | 変更 |
|---|---|
| D1 テーブル `users` / `kodawari` | なし |
| Domain エンティティ `User` / `Kodawari` / `KodawariText` / `Nickname` | なし |
| セッション設計（Cookie + sessionToken） | なし |
| エラーレスポンス形式 `{ error: { code, message } }` | なし |

---

## 1. KodawariListItem（既存型）

```ts
// backend/src/domain/repositories.ts
export interface KodawariListItem {
  readonly id: string;
  readonly nickname: string;
  readonly frontText: string;
  readonly backText: string;
}
```

**変更**: なし。FR-010 と同じく 4 フィールドのみ公開する。

---

## 2. KodawariRepository インターフェース（差分）

```ts
// backend/src/domain/repositories.ts
export interface KodawariRepository {
  findByUserId(userId: string): Promise<Kodawari | null>;
  upsert(input: { userId: string; frontText: string; backText: string }): Promise<Kodawari>;
  deleteByUserId(userId: string): Promise<{ deleted: boolean }>;

  // 差分: listRandom を削除し、決定的順序のページネーション付き list に置換
  list(input: { offset: number; limit: number }): Promise<{
    readonly items: ReadonlyArray<KodawariListItem>;
    readonly total: number;
  }>;
}
```

**ルール**:
- 並び順は `created_at DESC, id DESC`（決定的）— Research R1 参照。
- `offset` / `limit` はリポジトリには「事前バリデーション済みの安全な整数」が来る前提（型 `number`）。Use Case 層で検証してから呼び出す。
- `total` は `SELECT COUNT(*) FROM kodawari` の結果。

**D1 実装の SQL（参考）**:

```sql
-- items
SELECT k.id AS id, u.nickname AS nickname,
       k.front_text AS frontText, k.back_text AS backText
  FROM kodawari k
  JOIN users u ON u.id = k.user_id
 ORDER BY k.created_at DESC, k.id DESC
 LIMIT ? OFFSET ?;

-- total
SELECT COUNT(*) AS total FROM kodawari;
```

**InMemory 実装（テスト用）**:
- 配列を `createdAt DESC, id DESC` でソート（同 createdAt 時は id で安定化）。
- `.slice(offset, offset + limit)` で items を切り出し、`total = arr.length` を返す。

---

## 3. UseCase `listKodawari`（差分）

### 入力

```ts
export interface ListKodawariInput {
  readonly offset: unknown;  // 追加
  readonly limit: unknown;   // 既存
}
```

### 出力

```ts
export type ListKodawariResult =
  | {
      readonly ok: true;
      readonly items: ReadonlyArray<KodawariListItem>;
      readonly total: number;        // 追加
    }
  | { readonly ok: false; readonly code: 'VALIDATION_ERROR'; readonly message: string };
```

### バリデーションルール

| 入力 | 既定値 | 許容範囲 | 不正時 |
|---|---|---|---|
| `offset` | `0` | `Number.isFinite(n) && n >= 0` の整数（小数は `Math.floor`） | `VALIDATION_ERROR` |
| `limit` | `50` | `1 <= n <= 50` の整数（既存ロジック踏襲、`> 50` は 50 にクランプ） | `VALIDATION_ERROR` |

---

## 4. API レスポンス（差分）

### `GET /api/kodawari?offset=N&limit=M`

#### 成功時 (200)

```json
{
  "items": [
    { "id": "k_01...", "nickname": "みお", "frontText": "...", "backText": "..." }
  ],
  "total": 124
}
```

#### バリデーションエラー (400)

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "offset must be a non-negative integer" } }
```

#### `GET /api/kodawari/me` / `PUT /api/kodawari/me` / `DELETE /api/kodawari/me`

**変更なし**。

---

## 5. フロントエンド側の型（差分）

### `frontend/src/usecase/list-kodawari.ts`

```ts
export interface ListKodawariParams {
  readonly offset?: number;
  readonly limit?: number;
}

export async function listKodawari(
  deps: { api: ApiClient },
  params?: ListKodawariParams,
): Promise<Result<{ items: KodawariCard[]; total: number }, ApiError>>;
```

### `frontend/src/domain/kodawari.ts`（既存 `KodawariCard` 型）

**変更なし**: `{ id, nickname, frontText, backText }`。

### `frontend/src/presentation/hooks/use-kodawari-list.ts`（新規・任意）

```ts
// state: { items, total, offset, status: 'idle' | 'loading' | 'loaded' | 'error'; error?: string }
// actions: loadInitial(), loadMore()
// 算出値: hasMore = items.length < total
```

---

## 6. テスト観点（差分の根拠）

| テスト | 観点 |
|---|---|
| `usecase/__test__/list-kodawari.test.ts` (backend) | offset 未指定で 0 扱い / 既存件数より大きい offset で空配列 / offset 不正値で VALIDATION_ERROR / total が常に DB 総件数を返す / 並び順が createdAt DESC で安定 |
| `infrastructure/in-memory-repositories.ts` | createdAt DESC ソート + slice、id tie-breaker、複数件投入時のページネーション |
| `presentation/__test__/kodawari-route.test.ts` (backend) | `?offset=10&limit=5` 正常 / `?offset=abc` 400 / `?offset=-1` 400 / レスポンスに total 含む |
| `usecase/__test__/list-kodawari.test.ts` (frontend) | API へのクエリ送信、`total` を含む value 返却、エラー透過 |
| `components/__test__/KodawariGrid.test.tsx` | items に応じて grid が描画される、空のとき EmptyState |
| `components/__test__/LoadMoreButton.test.tsx` | hasMore=false で非表示、loading 中は disabled、押下で onClick |

---

## 7. マイグレーション影響

DB スキーマ変更なしのため、Wrangler マイグレーション追加は不要。
ただし、本フィーチャー以降は `kodawari.created_at` に対するインデックスが listing パフォーマンスに寄与する可能性がある（現状は数百件オーダで不要、将来課題として `idea/data-model.md` 側に提案するか否かは別件）。
