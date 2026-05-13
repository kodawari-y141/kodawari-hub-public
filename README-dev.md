# Kodawari Hub — 開発者ガイド

利用者向けの概要は [README.md](README.md) を、進行中の仕様や開発ログは
[dev-log.md](dev-log.md) を参照。

- 統治原則: [.specify/memory/constitution.md](.specify/memory/constitution.md)
- 構想資料（参照のみ・編集禁止）: [idea/](idea/) / デザインモック: [idea/design-brushup/](idea/design-brushup/)

## 前提

- Node.js **20 LTS**（[.nvmrc](.nvmrc) の値と一致すること）
- Yarn **4** (Berry)（Corepack 経由で自動解決）
- Git
- Cloudflare アカウントは不要（ローカル `wrangler dev` のみ使用）

## Setup

```bash
git clone <repo-url> kodawari-hub
cd kodawari-hub

# Corepack を有効化（初回のみ）
#   macOS / Linux:     corepack enable
#   Windows (admin):   corepack enable
#   Windows (非admin): スキップ可。以降のコマンドは `corepack yarn ...` の形で実行する。
corepack enable

# 依存インストール（ルート 1 回で両 workspace に展開）
yarn install --immutable
```

## D1 ローカル DB の初期化 (002-backend-api 以降)

バックエンド API (`/api/users`, `/api/kodawari`) を使う場合のみ、初回に 1 度だけ実行:

```bash
cd backend
corepack yarn wrangler d1 create kodawari-hub-db
# → 出力された database_id (UUID) を backend/wrangler.toml の [[d1_databases]] セクションに転記
#    (該当行はコメントアウトしてあるので、コメントを外して値を入れる)

corepack yarn wrangler d1 migrations apply kodawari-hub-db --local
# → 0001_initial.sql が当たり、users / kodawari テーブルが作られる
```

詳細手順は [specs/002-backend-api/quickstart.md](specs/002-backend-api/quickstart.md) を参照。

## Run（2 ターミナル構成）

```bash
# Terminal A — Backend (Cloudflare Workers ローカル)
yarn dev:backend            # = yarn workspace @kodawari-hub/backend dev
# → http://127.0.0.1:8787 で待受、GET /api/health が JSON を返す

# Terminal B — Frontend (Vite dev server)
yarn dev:frontend           # = yarn workspace @kodawari-hub/frontend dev
# → http://localhost:5173 で待受。/api/* は Vite proxy で Backend にプロキシ
```

ブラウザで <http://localhost:5173> を開き、画面に `status: ok` と ISO 形式の
`checkedAt` が表示されれば疎通成功。

## Verify

```bash
yarn lint     # ESLint (両 workspace) — exit 0 + 警告 0 件を期待
yarn test     # Vitest (両 workspace) — 全 PASS を期待
yarn workspace @kodawari-hub/frontend build   # tsc -b + vite build、bundle gzip < 100KB
yarn e2e      # Playwright E2E (FR-023 / US4)。初回は playwright install --with-deps chromium が必要
```

故意に失敗を仕込んだ場合（例: `backend/src/usecase/health.ts` の戻り値改変）に
`yarn test` が非ゼロで終了することを 1 度確認する運用を推奨。

E2E のローカル実行と手動受入確認の詳細手順は
[specs/003-frontend/quickstart.md](specs/003-frontend/quickstart.md) を参照。

## CI

GitHub Actions ワークフロー [.github/workflows/ci.yml](.github/workflows/ci.yml)
が、`main` への push と任意ブランチからの Pull Request をトリガに `yarn lint` と
`yarn test` を実行します。

### Branch protection (運用ルール: 弱い保護)

GitHub Free + private では classic branch protection も rulesets も **利用不可**
（要 GitHub Pro もしくは public 化）。
現状は技術的な強制をかけられないため、Constitution III の「lint/test 失敗 PR は
マージ不可」を **運用上のルール** として以下で代替する:

1. `main` には直接 push せず、必ず Pull Request 経由でマージする (CODEOWNERS 既定: `@kodawari-y141`)
2. PR では Checks タブで `ci` ワークフローが緑になっていることをマージ前に必ず確認する
3. オーナー権限で `gh pr merge --auto --squash <pr>` を使うと CI 緑成立後の自動 squash マージが
   有効化される（auto-merge 機能はリポジトリ側で有効済み）
4. リポジトリを public 化する、あるいは GitHub Pro にアップグレードした際は速やかに
   rulesets で `ci` を required status check として登録する（再開時は T031a を再オープン）

## Troubleshooting

- **`yarn` not found** — `corepack enable` を実行（または `corepack yarn ...` で代用）。
  それでも解決しない場合は `node -v` で Node 20 系が入っているか確認。
- **`corepack enable` が EPERM で失敗（Windows）** — `C:\Program Files\nodejs` への書き込み権限
  不足。管理者 PowerShell で一度だけ実行するか、`corepack yarn ...` の形で都度呼ぶ。
- **`/api/health` が 404** — Backend が起動していないか、Vite proxy 設定が未反映。
  両ターミナルを再起動して [frontend/vite.config.ts](frontend/vite.config.ts) の
  `server.proxy['/api']` を確認。
- **CORS error がブラウザに出る** — Vite proxy 経由（5173）で開けているか確認。
  5173 から直接 8787 を叩いていないかを確認。
- **CI で `yarn install --immutable` が失敗** — ローカルで `yarn install` を再実行して
  `yarn.lock` を更新し、再 push。

## Cloudflare デプロイ

本番は **Cloudflare Workers 単一デプロイ** で運用する。Worker が `/api/*` を Hono で
処理し、それ以外のパスは [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)
として `frontend/dist` を配信する (idea/session.md の「Pages と Workers を同一オリジン」
要件を 1 つの Worker で成立させるため)。

デプロイ実体は [.github/workflows/deploy.yml](.github/workflows/deploy.yml) で、
`main` への push 時のみ `lint → test → build → migrations → seed → wrangler deploy`
を直列実行する。

### 初回セットアップ (ユーザー作業)

1. **Cloudflare アカウント作成 / ログイン**
   - <https://dash.cloudflare.com/sign-up> でアカウントを用意する。
2. **wrangler でローカルから OAuth ログイン**
   ```bash
   corepack yarn workspace @kodawari-hub/backend exec wrangler login
   ```
3. **本番 D1 を作成**
   ```bash
   corepack yarn workspace @kodawari-hub/backend exec wrangler d1 create kodawari-hub-db-prod
   ```
   出力された `database_id` (UUID) を [backend/wrangler.toml](backend/wrangler.toml) の
   `[[env.production.d1_databases]]` セクションにある `database_id = "REPLACE_WITH_PROD_D1_ID"`
   に転記してコミットする。
4. **Cloudflare Account ID を控える**
   - <https://dash.cloudflare.com/> 右サイドバーの `Account ID` をコピー。
5. **Cloudflare API Token を発行**
   - <https://dash.cloudflare.com/profile/api-tokens> →「Create Token」→ `Edit Cloudflare Workers`
     テンプレートをベースに、対象アカウント / 全ゾーンで作成 (D1 の Edit 権限を含むこと)。
6. **GitHub Secrets を登録**
   - リポジトリの `Settings → Secrets and variables → Actions` で以下を登録。
     - `CLOUDFLARE_API_TOKEN` … 手順 5 で発行したトークン
     - `CLOUDFLARE_ACCOUNT_ID` … 手順 4 で控えた値

ここまで完了したら、`main` に push する (もしくは PR をマージする) と
`deploy` ワークフローが自動的に Cloudflare へ反映する。

### 公開 URL

デフォルトでは `https://kodawari-hub.<your-subdomain>.workers.dev` で配信される。
カスタムドメインを当てる場合は Cloudflare ダッシュボードの `Workers & Pages → kodawari-hub
→ Triggers → Custom Domains` から設定する (同一オリジン要件を維持するため、フロントと API は
必ず同じドメインに集約する)。

### デモ用シードデータ (50 件)

[backend/seed/seed.sql](backend/seed/seed.sql) に 50 ユーザー + 50 こだわりを定義しており、
デプロイのたびに **既存 seed (id LIKE 'seed_%') を全削除してから再投入** する
（本ファイルが seed の単一の正なので、編集 → デプロイで本番 DB が同期される）。
実ユーザーのレコードには影響しない。

- 識別接頭辞: `id` (users / kodawari) は `seed_user_NNN` / `seed_kdwr_NNN`、
  `session_token` は `seed_tok_` で始まる長めの乱数。
- ニックネームと本文はデモ表示が自然に見えるよう接頭辞を付けていない (フィルタは `id` 列で行う)。

一括削除コマンド (Cloudflare 側 / 本番 D1):

```bash
corepack yarn workspace @kodawari-hub/backend exec wrangler d1 execute \
  kodawari-hub-db-prod --remote --env production --command \
  "DELETE FROM kodawari WHERE id LIKE 'seed_%'; DELETE FROM users WHERE id LIKE 'seed_%';"
```

ローカル D1 に投入したい場合 (任意):

```bash
corepack yarn workspace @kodawari-hub/backend exec wrangler d1 execute \
  kodawari-hub-db --local --file=seed/seed.sql
```
