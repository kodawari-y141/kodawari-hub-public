# Quickstart: モノレポ環境構築と最低限の動作確認

本書は「クローンから 10 分以内にフロントエンド画面でバックエンド応答を確認する」までの
最短手順 (SC-001) を示す。詳細・トラブルシュートはルート `README.md` を参照。

## Prerequisites

- Node.js 20 LTS（`.nvmrc` の値と一致すること）
- Yarn 4 (Berry)（`corepack enable` で `package.json#packageManager` の指定が自動適用される）
- Git
- Cloudflare アカウントは不要（ローカル `wrangler dev` のみ使用）

## Setup

```bash
# 1. クローン
git clone <repo-url> kodawari-hub
cd kodawari-hub

# 2. Corepack を有効化（初回のみ。Yarn のバージョンを packageManager から自動解決）
corepack enable

# 3. 依存インストール（ルートで 1 回。全 workspace に展開される）
yarn install --immutable
```

## Run (2 ターミナル構成)

```bash
# Terminal A: Backend (Cloudflare Workers ローカル)
yarn dev:backend              # ルートで叩くエイリアス。中身は `yarn workspace @kodawari-hub/backend dev`
# → http://127.0.0.1:8787 で待受、GET /api/health が JSON を返す

# Terminal B: Frontend (Vite dev server)
yarn dev:frontend             # ルートで叩くエイリアス。中身は `yarn workspace @kodawari-hub/frontend dev`
# → http://localhost:5173 で待受。/api/* は Backend にプロキシ
```

ブラウザで `http://localhost:5173` を開き、画面に `status: ok` と `checkedAt: <ISO 文字列>` が
表示されれば疎通成功（**SC-001 の到達点**）。

## Verify (品質ゲート)

```bash
# Lint (全 workspace、ESLint flat config)
yarn lint
# 期待: exit 0、警告含めて 0 件

# Test (全 workspace、Vitest)
yarn test
# 期待: exit 0、各 workspace に最低 1 件のテスト、全件 PASS
```

故意に失敗を仕込んだ場合（例: `backend/src/usecase/health.ts` の戻り値を改ざん）に
`yarn test` が非ゼロで終了することを 1 度確認する（**FR-006 / SC-004 の検証**）。

## CI Verification

1. 任意のブランチを GitHub に push。
2. GitHub Actions の `ci` ワークフローが `lint` → `test` を実行することを Checks 画面で確認。
3. PR を作成し、`main` の branch protection rule で `ci` が required status check に
   設定されていることを Settings → Branches で確認。

## Smoke test for /api/health (任意)

```bash
curl -sS http://127.0.0.1:8787/api/health
# 期待: {"status":"ok","checkedAt":"2026-..."}（200 OK、Cache-Control: no-store）
```

## Troubleshooting

- **`yarn` not found**: `corepack enable` を実行。それでも解決しない場合は Node 20 が
  入っているか `node -v` で確認。`.nvmrc` 推奨。
- **`/api/health` が 404**: Backend が起動していないか、Vite proxy 設定が未反映。
  `frontend/vite.config.ts` の `server.proxy['/api']` を確認、両ターミナルを再起動。
- **CORS error がブラウザに出る**: 同一オリジン構成を取れていない。Vite proxy 経由で
  アクセスしていることを確認（5173 から直接 8787 に投げていないか）。
