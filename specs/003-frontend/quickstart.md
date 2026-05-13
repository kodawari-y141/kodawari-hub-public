# Quickstart: 003-frontend

**Audience**: 開発者 (人間 + AI エージェント)
**Goal**: ローカルで 003-frontend のフロントエンドを起動し、ニックネーム登録 → こだわり upsert → 公開ランダム閲覧 → E2E 実行までを再現する手順を最短で示す。

---

## 0. 前提

- Node 20 LTS + Yarn 4 + Git (README.md と一致)
- 002-backend-api が起動できる状態であること (`backend/wrangler.toml` に D1 `database_id` 設定済み)
- `corepack enable` 済み
- Cloudflare アカウントは不要 (ローカル `wrangler dev` で完結)

## 1. 依存インストール

```bash
# リポジトリルートで
corepack yarn install --immutable

# Playwright のブラウザバイナリ取得 (初回のみ)
corepack yarn workspace @kodawari-hub/frontend exec playwright install --with-deps chromium
```

## 2. ローカル開発サーバの起動

2 ターミナルで:

```bash
# Terminal 1: Backend (Workers + D1 local)
corepack yarn dev:backend         # http://127.0.0.1:8787

# Terminal 2: Frontend (Vite, /api → 8787 proxy)
corepack yarn dev:frontend        # http://127.0.0.1:5173
```

ブラウザで `http://127.0.0.1:5173` を開く。Cookie が無い初訪問では、トップ画面 (`/`) のヒーロー領域に **インラインで** ニックネーム入力フォームが表示される (Clarifications Q1)。

### 2.1 D1 を空にして始めたいとき

```bash
corepack yarn workspace @kodawari-hub/backend exec wrangler d1 execute kodawari-hub-db --local \
  --command "DELETE FROM kodawari; DELETE FROM users;"
```

## 3. 手動受け入れ検証 (US1〜US3)

### 3-1 (US1) ニックネーム登録

1. `http://127.0.0.1:5173` を新規ブラウザプロファイル (Cookie 空) で開く
2. ヒーロー領域のニックネーム入力欄に `やまだ` を入力 → 送信
3. **期待**:
   - ローディング後にヒーロー領域が「ようこそ、やまださん」+「自分のこだわり」リンクに差し替わる
   - ページ上部のメッセージバナーに `success` 表示「ようこそ、やまださん」(`role="status"`)
   - DevTools の Application > Cookies で `session_token` が設定されている

### 3-2 (US2) 自分のこだわり登録 / 更新 / 削除

1. ヒーローの「自分のこだわり」リンクをクリック → `/me` に遷移
2. 未登録フォームに `frontText: コーヒーは深煎り` / `backText: 豆は産地で選ぶ` を入力 → 保存
3. **期待**: 「登録しました」バナー、フォームが「編集モード」に切り替わる
4. リロード後も同じ内容が表示される
5. `frontText` を `紅茶も好き` に変更 → 保存 → 「更新しました」バナー
6. 削除ボタン → 確認ダイアログ「OK」→ 「削除しました」バナー、フォームが未登録状態に戻る

### 3-3 (US3) ランダム閲覧 + カード裏返し

1. 別のブラウザプロファイル (Cookie 別) で 2 人目を登録し、別のこだわりを登録する
2. 元のプロファイルでトップ画面 (`/`) を開く
3. **期待**:
   - 自分と他者のカードがランダム順、複数列で自動スクロール
   - 任意のカードに Tab で focus → **Enter または Space** で裏返り、`backText` + 投稿者ニックネームが表示される (Clarifications Q2)
   - リロードして順序が変わる

### 3-4 (Clarifications Q4) `prefers-reduced-motion` 動作確認

1. OS の設定で「視覚効果を減らす」を有効化 (Windows: 設定 > アクセシビリティ > 視覚効果 / macOS: システム設定 > アクセシビリティ > ディスプレイ > 動きを減らす)
2. ブラウザをリロード
3. **期待**:
   - 列の自動スクロールが停止し、通常の縦スクロールで一覧を見られる
   - カードクリック / Enter / Space で **アニメーションなしで瞬時に** 表/裏が切替わる (機能は維持)

## 4. 単体テストの実行

```bash
# ルートで両 workspace のテストを実行
corepack yarn test
```

- 期待: ESLint Pass、Vitest 全 PASS。

## 5. E2E テストの実行

```bash
# Playwright の webServer 機能でフロント + バックエンド dev を自動起動
corepack yarn workspace @kodawari-hub/frontend e2e
```

- 初回はブラウザバイナリのダウンロードに時間がかかる場合あり
- D1 はテスト前に `globalSetup` でクリーンアップされる
- 失敗時のトレース / スクリーンショットは `frontend/playwright-report/` に出力

### 5.1 対話的デバッグ (実装中)

**Playwright MCP** を使ってブラウザ操作する。MCP が利用可能な環境で:

- 5173 を開いて状態確認
- セレクタを試す (例: `getByRole('alert')` / `getByRole('status')` でバナーを掴む)
- ステップ実行で表示崩れを観察

CI 上は MCP は使えないので `playwright test` 一本で完結する。

## 6. CI で何が走るか

`.github/workflows/ci.yml` (本フェーズで拡張) が以下を直列実行:

1. `corepack yarn install --immutable`
2. `corepack yarn lint`
3. `corepack yarn test`
4. `corepack yarn workspace @kodawari-hub/frontend e2e`

すべて exit 0 のときのみ PR がマージ可能。

## 7. デプロイ (Cloudflare Pages)

- ビルド: `corepack yarn workspace @kodawari-hub/frontend build` → `frontend/dist/`
- Pages の Build output directory: `frontend/dist`
- SPA fallback: `frontend/public/_redirects` に `/* /index.html 200`
- API ルーティング: 同一オリジン下で `/api/*` を Workers (Functions または別 Worker) に向ける。本フェーズではバックエンドのデプロイは別 PR で実施するため、本リポジトリでは設定ファイルの追加のみ。

## 8. トラブルシュート

| 症状 | 原因の候補 | 対処 |
|---|---|---|
| `/api/...` が 404 | Vite proxy が動いていない / バックエンド未起動 | Terminal 1 で `wrangler dev` ログを確認 |
| Cookie が保存されない | `Secure` 属性 + 平 http で動作 | Vite dev は `http://127.0.0.1:5173` で動くが SameSite=Strict + Secure でもブラウザは保存する。Safari の場合 `localhost` を使う |
| E2E が `EADDRINUSE: 8787` | 別プロセスが Wrangler を掴んでいる | `playwright.config.ts` の `webServer.reuseExistingServer: true` で既存利用、または別プロセス停止 |
| 文字数カウントがずれる | backend と frontend で異なる locale を `Intl.Segmenter` に渡している | 両者とも `'ja'` を渡しているか確認 |
| カードのアニメーションが効かない | `prefers-reduced-motion: reduce` が ON | OS 設定を確認。これは仕様 (Clarifications Q4) |

## 9. 参考リンク

- [.specify/memory/constitution.md](../../.specify/memory/constitution.md)
- [specs/003-frontend/spec.md](spec.md)
- [specs/003-frontend/research.md](research.md)
- [specs/003-frontend/data-model.md](data-model.md)
- [specs/003-frontend/contracts/frontend-api-consumption.md](contracts/frontend-api-consumption.md)
- [specs/002-backend-api/contracts/api-users.md](../002-backend-api/contracts/api-users.md)
- [specs/002-backend-api/contracts/api-kodawari.md](../002-backend-api/contracts/api-kodawari.md)
- [idea/design.md](../../idea/design.md)
