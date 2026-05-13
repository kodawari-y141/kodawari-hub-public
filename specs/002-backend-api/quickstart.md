# Quickstart: バックエンド API (002-backend-api)

本書は 002 ブランチを取得した開発者が、ローカル D1 を初期化し、6 エンドポイントを
手元で疎通させるまでの最短手順。詳細は `README.md` および各 contract ファイルを参照。

## Prerequisites

- 001-scaffold-monorepo のセットアップが完了している (Node 20 / Yarn 4 / Corepack / `yarn install` 済)
- ローカルで `yarn dev:backend` (= `wrangler dev --local`) が起動できる

## 1. 依存追加 (002 で新規)

```bash
yarn workspace @kodawari-hub/backend add zod
```

## 2. D1 ローカルデータベースを作成

初回のみ:

```bash
cd backend
corepack yarn wrangler d1 create kodawari-hub-db
# → 出力された database_id を `backend/wrangler.toml` の [[d1_databases]] セクションに転記
```

`backend/wrangler.toml` 例 (本仕様で追記する部分):

```toml
[[d1_databases]]
binding = "DB"
database_name = "kodawari-hub-db"
database_id = "<上で得た UUID>"
migrations_dir = "migrations"
```

## 3. マイグレーション適用 (ローカル)

```bash
cd backend
corepack yarn wrangler d1 migrations apply kodawari-hub-db --local
# → 0001_initial.sql が当てられ、users / kodawari テーブルが作られる
```

確認:

```bash
corepack yarn wrangler d1 execute kodawari-hub-db --local --command "SELECT name FROM sqlite_master WHERE type='table'"
# users, kodawari, _cf_KV (内部) が出ること
```

## 4. ローカル起動と疎通

```bash
# Terminal A
yarn dev:backend
# → http://127.0.0.1:8787 待受

# Terminal B (任意で frontend も)
yarn dev:frontend
```

## 5. 6 エンドポイントのスモークテスト

`session_cookie.txt` に Cookie を保存しながら順番に叩く。

### ヘルスチェック (既存)

```bash
curl -sS http://127.0.0.1:8787/api/health
# → {"status":"ok","checkedAt":"..."}
```

### 5-1. POST /api/users — ニックネーム登録

```bash
curl -sS -i -c session_cookie.txt -X POST \
  -H 'Content-Type: application/json' \
  -d '{"nickname":"やまだ"}' \
  http://127.0.0.1:8787/api/users

# 期待: HTTP/1.1 201, Set-Cookie: session_token=...; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=31536000
# Body: {"user":{"id":"...","nickname":"やまだ"}}
```

バリデーション失敗例:

```bash
curl -sS -X POST -H 'Content-Type: application/json' -d '{"nickname":""}' http://127.0.0.1:8787/api/users
# → 400, {"error":{"code":"VALIDATION_ERROR",...}}
```

既存セッション衝突例:

```bash
curl -sS -i -b session_cookie.txt -X POST -H 'Content-Type: application/json' -d '{"nickname":"べつめい"}' http://127.0.0.1:8787/api/users
# → 409, {"error":{"code":"SESSION_ALREADY_EXISTS",...}}
```

### 5-2. GET /api/users/me — 自分情報取得

```bash
curl -sS -b session_cookie.txt http://127.0.0.1:8787/api/users/me
# → 200, {"user":{"id":"...","nickname":"やまだ"}}
```

未認証:

```bash
curl -sS -i http://127.0.0.1:8787/api/users/me
# → 401, {"error":{"code":"UNAUTHORIZED",...}}
```

### 5-3. GET /api/kodawari/me — 自分のこだわり (未登録)

```bash
curl -sS -b session_cookie.txt http://127.0.0.1:8787/api/kodawari/me
# → 200, {"kodawari":null}
```

### 5-4. PUT /api/kodawari/me — 自分のこだわり upsert (新規)

```bash
curl -sS -i -b session_cookie.txt -X PUT \
  -H 'Content-Type: application/json' \
  -d '{"frontText":"コーヒーは深煎り","backText":"豆は産地で選ぶ"}' \
  http://127.0.0.1:8787/api/kodawari/me

# 期待: 201, {"kodawari":{"id":"...","frontText":"コーヒーは深煎り","backText":"豆は産地で選ぶ"}}
```

再度 PUT (上書き):

```bash
curl -sS -i -b session_cookie.txt -X PUT \
  -H 'Content-Type: application/json' \
  -d '{"frontText":"紅茶も好き","backText":"ストレート派"}' \
  http://127.0.0.1:8787/api/kodawari/me
# → 200, ボディは更新後の内容
```

### 5-5. GET /api/kodawari — 全こだわりランダム順

```bash
curl -sS 'http://127.0.0.1:8787/api/kodawari?limit=20'
# → 200, {"items":[{"id":"...","nickname":"やまだ","frontText":"...","backText":"..."}]}
# 連続呼び出しで毎回順序が変わることを確認
```

### 5-6. DELETE /api/kodawari/me — 自分のこだわり削除

```bash
curl -sS -i -b session_cookie.txt -X DELETE http://127.0.0.1:8787/api/kodawari/me
# → 204 No Content (ボディなし)

# 再度 GET で未登録に戻ったことを確認
curl -sS -b session_cookie.txt http://127.0.0.1:8787/api/kodawari/me
# → 200, {"kodawari":null}
```

## 6. ハーネス検証

```bash
yarn lint   # ESLint 0 件
yarn test   # Vitest 全 PASS (新規追加のテストを含む)
```

## 7. ローカル D1 のリセット (任意)

```bash
cd backend
corepack yarn wrangler d1 execute kodawari-hub-db --local --command "DELETE FROM kodawari; DELETE FROM users;"
```

## Troubleshooting

- **`Cannot find binding "DB"`**: `wrangler.toml` の `[[d1_databases]]` を見直す。`migrations_dir` 含めて記入。
- **`no such table: users`**: マイグレーション未適用。手順 3 を実行。
- **401 ばかり返る**: Cookie が `Secure` 属性のためブラウザが `localhost` で送らないケースがある。
  curl は `-b session_cookie.txt` で明示的に Cookie を送れば問題なし。ブラウザは `localhost` 例外で `Secure` Cookie を許容する。
