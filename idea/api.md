# API設計

## 共通仕様

- ベースパス: `/api`
- レスポンス形式: JSON
- 認証: Cookie（sessionToken）によるセッション識別

## エンドポイント

### POST /api/users

ニックネーム登録 + セッション発行。初回アクセス時に呼び出す。

- リクエスト: `{ "nickname": string }`
- レスポンス: `201 Created` + Set-Cookie（sessionToken）
- バリデーション: nickname 必須、空文字不可、最大20文字（全角基準）

### GET /api/users/me

自分のユーザー情報取得。編集画面でのカード情報表示に使用。

- 認証: 必須（Cookie）
- レスポンス: `{ "id": string, "nickname": string }`

### GET /api/kodawari

全こだわりをランダム順で取得。トップページの表示用。
再取得ボタンで再リクエストし、異なるランダム順で返す。

- 認証: 不要
- クエリパラメータ: `limit`（デフォルト30〜50、デザイン確定後に決定）
- レスポンス: `[{ "id": string, "nickname": string, "frontText": string, "backText": string }]`

### GET /api/kodawari/me

自分のこだわりを取得。編集画面での現在値表示に使用。

- 認証: 必須（Cookie）
- レスポンス: `{ "id": string, "frontText": string, "backText": string }` または `null`（未登録時）

### PUT /api/kodawari/me

自分のこだわりを登録・更新（upsert）。

- 認証: 必須（Cookie）
- リクエスト: `{ "frontText": string, "backText": string }`
- レスポンス: `200 OK`（更新時）/ `201 Created`（新規時）
- バリデーション: frontText / backText 必須、空文字不可、最大100文字

### DELETE /api/kodawari/me

自分のこだわりを削除。

- 認証: 必須（Cookie）
- レスポンス: `204 No Content`
