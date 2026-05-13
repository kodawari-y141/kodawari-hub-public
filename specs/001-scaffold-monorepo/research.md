# Phase 0 Research: モノレポ環境構築と最低限の動作確認

仕様の Clarifications で主要な不確定要素は解消済み。本ファイルでは、Plan 作成上の選択肢で
かつ調査が必要だった事項について「Decision / Rationale / Alternatives considered」を残す。

## R1. Monorepo ツール選定

- **Decision**: Yarn 4 (Berry) の workspaces を採用。`nodeLinker: node-modules` を採用し
  Plug'n'Play は使わない。
- **Rationale**:
  - Constitution V が Cloudflare Workers 互換を MUST にしており、Wrangler 3 や `@cloudflare/vite-plugin`
    系は `node_modules` 物理レイアウトを前提に構築されている。PnP では一部の loader が動かない
    既知例があるため、互換性最優先で `node-modules` リンカを選ぶ。
  - Yarn 4 は Corepack 公式対応で、`packageManager: yarn@4.x` を `package.json` に書くだけで OS 横断で
    バージョン揃えが可能。Clarification Q1 の決定と整合。
- **Alternatives considered**:
  - npm workspaces: シンプルだが、Cloudflare の現行ツールチェーンとの組み合わせ事例が Yarn より少なく、
    `wrangler` の事前バンドル時に hoisting 周りの相性が出やすい。
  - pnpm: 高速・厳密だが symlink ベースのため Wrangler ローカルランタイムで稀に不具合報告あり。
    学習目的のプロジェクトでデバッグ負荷を避けたい。

## R2. Frontend ↔ Backend のローカル疎通方式

- **Decision**: Vite dev server の `server.proxy['/api'] = 'http://127.0.0.1:8787'` を採用。
- **Rationale**: Clarification Q2 のとおり、本番の同一オリジン構成（CORS 不要）をローカルでも
  再現できる。Frontend コードはすべての API 呼び出しを相対パス `/api/...` で書ける。
- **Alternatives considered**:
  - 別ポート + `cors()` ミドルウェア: Clarification Q2 で却下。本番との差分を抱える。
  - `wrangler pages dev` 統合: Frontend と Backend を 1 プロセスにできるが、ホットリロードの相互
    干渉と、Vite ベースの React HMR が `wrangler pages dev` 経由だと挙動が不安定。
  - Vite Middleware Mode に Hono を統合: 1 プロセス化はできるが Workers 環境固有 API（`Env`,
    `ExecutionContext`）を Node ランタイムでエミュレートする必要があり、本番との乖離が増える。

## R3. Test-First の対象レイヤ

- **Decision**: Use Case 層 (`backend/src/usecase/__test__/health.test.ts`) で Red→Green を成立させる。
  Presentation 層 (`/api/health` ルート) は薄いラッパーとし、初期スキャフォールドでは単体テスト未作成。
- **Rationale**: Clarification Q3 に基づく。Constitution II が Domain / Use Case 優先を MUST に
  しており、Workers ランタイム依存の Presentation 層テストはコストが見合わない。
- **Alternatives considered**:
  - `app.request()` による Hono 統合テスト: Workers 風の `fetch` を直接叩けるが、Use Case を
    分離した段階で純関数テストの方が単純で速い。後続仕様で重要なルートが増えた段階で導入する。
  - `@cloudflare/vitest-pool-workers` での E2E 風テスト: Vitest 環境を `workerd` 上で動かせる
    が、依存追加と設定が増える。本仕様の YAGNI に反する。

## R4. CI ワークフローの構成

- **Decision**: `.github/workflows/ci.yml` 単一ジョブ。トリガは `push: branches: [main]` と
  `pull_request:`。手順: checkout → `corepack enable` → `yarn install --immutable` →
  `yarn lint` → `yarn test`。`main` の branch protection は GitHub UI で別途設定。
- **Rationale**: Clarification Q4 のとおり。`main` 保護を required status check で結びつけることで
  Constitution III の「lint/test 失敗 PR はマージ不可」を技術的に保証する。
- **Alternatives considered**:
  - 全ブランチ push でも CI を回す: アクション分の消費が増える。学習プロジェクトでは過剰。
  - lint と test を別ジョブ並列化: 高速化できるが、初期スキャフォールドではジョブ数を最小に
    保ち YAML を読みやすくする方を優先。

## R5. Wrangler ローカル開発の認証要件

- **Decision**: `wrangler dev` をローカル限定モード（`--local` がデフォルト）で起動する想定。
  Cloudflare アカウントへのログインは不要。`wrangler.toml` には `name` と `main` と
  `compatibility_date` のみ最小定義し、bindings は持たない。
- **Rationale**: spec の Assumptions「ログイン不要で動作」と整合。D1 binding 等は後続仕様で
  追加する。
- **Alternatives considered**:
  - 開発者ごとに Cloudflare アカウントへログイン: スキャフォールドの障壁が高くなり SC-001
    （10 分以内到達）を満たしにくい。

## R6. Vitest の構成方式

- **Decision**: ルートに `vitest.workspace.ts` を置き、`frontend` と `backend` の 2 プロジェクトを
  集約する。`yarn test` はルートから 1 度の `vitest run` で両 workspace を実行する。
  各 workspace 配下にも `vitest.config.ts` を置き、Frontend は `environment: 'jsdom'`、
  Backend は `environment: 'node'`（本仕様での `getHealthStatus()` は純関数のため）。
- **Rationale**: FR-006「ルート 1 コマンド」を満たし、各 workspace 固有の test 環境も明示できる。
- **Alternatives considered**:
  - `yarn workspaces foreach run test`: workspace 数が増えてもスケールするが、エラー集約と
    報告体験は `vitest.workspace.ts` の方が一貫している。

## R7. ESLint 設定の置き場所

- **Decision**: ルートに `eslint.config.js`（flat config）を 1 ファイル置き、`frontend/**` と
  `backend/**` をターゲットに含める。React 系の追加ルールは `frontend/**` 限定の override で
  適用、Workers 環境向けの `no-restricted-globals`（例: `process`, `__dirname` を Backend で禁止）は
  `backend/**` の override で適用。
- **Rationale**: Constitution III「設定が無い workspace があってはならない」を 1 設定で満たし、
  重複設定の維持コストを抑える。
- **Alternatives considered**:
  - workspace ごとに独立した `eslint.config.js`: ルールの一貫性維持が難しい。
  - `eslint-plugin-import-x` での Layer 依存方向の強制（domain は usecase/infra に依存しない等）:
    後続仕様で導入予定。スキャフォールドでは未導入（YAGNI）。

## R8. Frontend の最小テスト構成

- **Decision**: `frontend/src/App.test.tsx` に Vitest + `@testing-library/react` で 1 件、
  「初期表示時に loading 文言が描画される」を確認する単体テストを置く。`/api/health` への fetch は
  MSW 等を使わず、`global.fetch` を `vi.fn()` で置き換えるシンプルなモックで済ませる。
- **Rationale**: FR-006 が「各 workspace に最低 1 件のテスト」を要求。MSW を導入すると依存が
  膨らみ YAGNI に反する。
- **Alternatives considered**:
  - MSW (Mock Service Worker) の導入: 後続で API モックが複雑化したら導入。
  - Playwright の e2e: スコープ外。

## R9. TypeScript 設定の共有

- **Decision**: ルート `tsconfig.base.json` に `strict: true`、`target: ES2022`、`module: ESNext`、
  `moduleResolution: Bundler` などの共通設定を置き、各 workspace の `tsconfig.json` が
  `extends: "../tsconfig.base.json"` で継承する。
- **Rationale**: Constitution 全般が「同じ厳格度を全 workspace に適用」する前提で書かれている。
- **Alternatives considered**: workspace ごとに独立した tsconfig: 一貫性が失われやすい。

## R10. README の構成

- **Decision**: ルート `README.md` に以下の節を置く。前提（Node 20 + Yarn 4 + Corepack）、
  セットアップ手順 (`corepack enable && yarn install`)、起動手順（`yarn dev:backend` と
  `yarn dev:frontend` を 2 ターミナルで）、確認手順（ブラウザで `http://localhost:5173`、
  画面に `status: ok` が表示）、Lint/Test/CI の一行説明、トラブルシュート（Node/Yarn 不一致）。
- **Rationale**: FR-010 と SC-001（10 分以内到達）を満たす。
- **Alternatives considered**: README を分割（CONTRIBUTING / DEVELOPMENT 等）: 規模に対して過剰。
