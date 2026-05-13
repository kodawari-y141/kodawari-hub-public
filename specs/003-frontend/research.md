# Phase 0 Research: 003-frontend

**Date**: 2026-05-13
**Spec**: [spec.md](spec.md)
**Goal**: Spec の Technical Context に残るすべての NEEDS CLARIFICATION 候補を解消し、設計判断を 1 つに固定する。spec の Clarifications セッション (2026-05-13) で確定済みの 4 件 (UI 配置 / カードキー / バナー / `prefers-reduced-motion`) は research 側で実装ガイドに展開する。

---

## R1: フロント技術スタックの基本選定

- **Decision**:
  - 言語: TypeScript 5.5+ / Node 20 LTS (ルート `.nvmrc` と一致)
  - UI: React 19.2 + ReactDOM 19.2 (`frontend/package.json` 既定値)
  - ビルド: Vite 5.4
  - スタイリング: Tailwind CSS v3 (新規導入)
  - テスト: Vitest 2.1 + React Testing Library 16 (既存)
  - E2E: Playwright (`@playwright/test`) を新規導入
  - 配信: Cloudflare Pages、ローカルは Vite dev server (5173) → Wrangler dev (8787) への `/api` proxy
- **Rationale**: Constitution V (Cloudflare 整合) と `idea/tech-stack.md` / `idea/design.md` の Tailwind 指定を満たす。Vitest / RTL は monorepo 既存設定をそのまま継承できる。
- **Alternatives considered**:
  - Next.js / Remix: Constitution IV (YAGNI) と Cloudflare Pages 静的配信の前提を破る ─ Vite + React で十分。
  - CSS Modules / styled-components: `idea/design.md` で Tailwind を明示しているため不採用。
  - Cypress: Playwright の方が Cloudflare 環境でのヘッドレス安定性と DevTools プロトコルアクセスに優れる。

---

## R2: ルーティング戦略

- **Decision**: `react-router-dom` を入れず、**自前 pathname ベースの最小ルータ** を `frontend/src/presentation/router/` に実装する。経路は `/` (トップ閲覧 + 未認証時のニックネーム入力) と `/me` (自分のこだわり) の 2 つ。
- **Rationale**: 画面 2 つ・ネスト無し・ガード必要箇所も 1 箇所のみで、`react-router-dom` の導入コスト (約 50KB gzipped) と概念面のオーバーヘッドが Constitution IV (YAGNI) に反する。`window.location.pathname` + `popstate` イベント + `history.pushState` で 50 行未満のフックを書ける。
- **Alternatives considered**: react-router-dom@7 / hash routing。前者は過剰機能、後者は Pages の SPA fallback で不要。
- **Implementation note**: Cloudflare Pages 側に `frontend/public/_redirects` で `/* /index.html 200` を置く。
- **Auth との関係 (Clarifications Q1)**: `/me` で未認証を検知したら `/` へ `history.replaceState` 経由でリダイレクトする。`/` のヒーローに常設されているニックネーム入力フォームがそのまま受け皿になる。

---

## R3: 状態管理

- **Decision**: 外部状態管理ライブラリ (Redux / Zustand / Jotai) は導入しない。
  - グローバル: `AuthContext` (React Context) のみ。`{ status: 'loading' | 'unauthenticated' | 'authenticated'; me?: User; refresh(): Promise<void> }` を提供。
  - 画面ローカル: `useState` / `useReducer`。
  - サーバー状態キャッシュ (React Query 等) も不採用。`no-store` と整合させ、毎回 fetch する。
- **Rationale**: Constitution IV。3 画面しかなく、画面間で共有する状態は「自分は誰か」だけ。
- **Alternatives considered**: TanStack Query / Zustand — 利点が薄い。

---

## R4: API クライアント (fetch ラッパ)

- **Decision**: `frontend/src/infrastructure/api-client.ts` に薄い fetch ラッパを実装する。
  - 既定値: `credentials: 'include'` + `cache: 'no-store'` + `Content-Type: application/json` (body 有時のみ)
  - レスポンスは `Result<T, ApiError>` に正規化 (`{ ok: true; value: T } | { ok: false; error: ApiError }`)。
  - 401 受信時は `AuthContext.refresh()` 経由で `status: 'unauthenticated'` へ遷移させるためのコールバック (`onUnauthorized`) を Context 経由で注入。
- **Rationale**: Use Case 層を fetch から切り離し、Vitest で `fetch` をモック (`vi.stubGlobal('fetch', ...)`) するだけでテストできる。
- **Alternatives considered**: axios / ky / openapi-fetch — バンドル増。OpenAPI 未提供。

---

## R5: フォーム / 入力バリデーション

- **Decision**: `react-hook-form` / Zod (フロント側) は使わない。
  - ニックネーム / `frontText` / `backText` のバリデーションは **`frontend/src/domain/`** に純関数として実装し、バックエンドの `Nickname.parse` / `KodawariText.parse` と同一仕様 (`Intl.Segmenter('ja', { granularity: 'grapheme' })` で 1〜20 / 1〜100、`trim()` 後空チェック) で再現する。
  - React 側は `onSubmit` で `parse` を呼び、Result から `error.message` を state に保存して表示するだけ。
- **Rationale**: Domain 層を frontend 側でも持つことで Constitution I (Clean Architecture) を frontend にも適用。
- **Alternatives considered**: Zod (frontend) — Domain 層の独立性が薄まる。

---

## R6: カード裏返しアニメーション

- **Decision**: 純 CSS 3D 変換で実装する。
  - 外側に `perspective: 1000px` を持つラッパ、内側カードに `transform-style: preserve-3d` と `transition: transform 0.6s`、表/裏それぞれを絶対配置で重ね `backface-visibility: hidden`。
  - **実装は `<button type="button" aria-pressed={flipped}>` をルート要素に使う** (Spec FR-011 / Clarifications Q2)。これによりブラウザの Enter / Space ネイティブ挙動でアクティベートされ、追加キーハンドラ不要。
  - アニメーション中の再クリックはハンドラ内で `transitionend` を待つフラグでガード。
  - **`prefers-reduced-motion: reduce` 時** (Clarifications Q4): `transition: none` を CSS で適用し、`flipped` 状態のみが瞬時に切替わる動作にする。機能 (裏返し) は保持。
- **Rationale**: framer-motion / react-spring を入れずに済む。Tailwind のカスタムユーティリティで配色 + 角丸 + シャドウは表現可能。Constitution IV (YAGNI)。
- **Alternatives considered**: framer-motion / WebGL — 過剰。

---

## R7: 複数列の自動スクロール

- **Decision**: CSS `@keyframes` による infinite linear translate で実現する。
  - 1 列ぶんのカード配列を 2 回連結 (`items.concat(items)`) し、`animation: scroll-col-up 60s linear infinite` で 50% 地点まで上方向に動かす (`translateY(-50%)`)。
  - 列ごとに方向 (上/下) と速度 (45s〜75s) を変えて「左右交互・ゆっくり」を表現。
  - **`prefers-reduced-motion: reduce` 時** (Clarifications Q4): `animation: none` を CSS の `@media (prefers-reduced-motion: reduce)` で適用し、列は静的レイアウト (通常のスクロール) に切替える。
  - 列数: モバイル 1 列、`sm`(640px) 以上 2 列、`lg`(1024px) 以上 3 列を Tailwind `grid-cols-*` で切替。
- **Rationale**: ブラウザネイティブ最適化に乗れる。JS で `requestAnimationFrame` 制御するより低リスク。
- **Alternatives considered**: requestAnimationFrame / IntersectionObserver — 実装複雑。

---

## R8: グラフェム計測 (backend と同期)

- **Decision**: `frontend/src/domain/grapheme.ts` に `const segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' })` をモジュールスコープで生成し `graphemeLength(s)` を export する。実装は backend の `backend/src/domain/grapheme.ts` と同一にする。
- **Rationale**: ブラウザの `Intl.Segmenter` は Chromium 87+ / Safari 14.1+ / Firefox 125+ で利用可能。
- **Alternatives considered**: `Array.from` / `grapheme-splitter` — backend と乖離するか、bundle 肥大化。

---

## R9: Tailwind 導入手順

- **Decision**:
  - `frontend/package.json` に `tailwindcss`, `postcss`, `autoprefixer` を devDeps として追加。
  - `frontend/tailwind.config.ts` を新設し、`content: ['./index.html', './src/**/*.{ts,tsx}']` を指定。
  - `frontend/postcss.config.js` (CommonJS) を新設 (`tailwindcss` + `autoprefixer`)。
  - `frontend/src/index.css` を新設し、`@tailwind base; @tailwind components; @tailwind utilities;`。`main.tsx` の冒頭で import。
  - カラーパレットを `tailwind.config.ts` の `theme.extend.colors` に `idea/design.md` の値で定義 (`primary: '#A31E3A'`, `primaryHover: '#8A1931'`, `primaryLight: '#F9E8EB'`, `background: '#FAFAFA'`, `surface: '#FFFFFF'`, `textPrimary: '#1A1A1A'`, `textSecondary: '#6B7280'`, `border: '#E5E7EB'`)。
  - root `eslint.config.js` の `ignores` は既に `**/*.config.js` / `**/*.config.ts` を含むため、`tailwind.config.ts` / `postcss.config.js` は追加対応不要。
- **Rationale**: `idea/design.md` のパレット遵守 + Tailwind v3 標準フロー。
- **Alternatives considered**: Tailwind v4 — Vite 連携の事例がまだ薄く Constitution V (堅実性) で v3 採用。

---

## R10: Playwright 導入と E2E 実行方式

- **Decision**:
  - `@playwright/test` を frontend workspace の devDependencies に追加。`yarn workspace @kodawari-hub/frontend exec playwright install --with-deps chromium` を初回 / CI で実行 (`idea/` に他ブラウザ網羅要求は無いため Chromium のみ)。
  - `frontend/playwright.config.ts` を新設。`webServer` を使い、Playwright 起動時に **2 つのサーバを並列起動**:
    1. `corepack yarn workspace @kodawari-hub/backend dev` (Wrangler dev、port 8787)
    2. `corepack yarn workspace @kodawari-hub/frontend dev -- --port 5173` (Vite、`/api` proxy 経由でバックエンドへ)
    - `baseURL: 'http://127.0.0.1:5173'`。
  - テストは `frontend/e2e/*.spec.ts` に配置 (Vitest の `include` `src/**/*.test.{ts,tsx}` とぶつからない)。
  - ルート `package.json` に `"e2e": "yarn workspace @kodawari-hub/frontend e2e"`、frontend 側に `"e2e": "playwright test"`、`"e2e:reset": "wrangler d1 execute kodawari-hub-db --local --command='DELETE FROM kodawari; DELETE FROM users;'"` を追加。
  - ローカル D1 はテスト前に `globalSetup` で `e2e:reset` 相当を実行する (`spawnSync('corepack', ['yarn','workspace','@kodawari-hub/backend','exec','wrangler', ...])`)。
  - 各テストは独立した browser context で動かす (Cookie が漏れない)。
  - **対話的ブラウザ検証** (実装中の動作確認 / デバッグ): **Playwright MCP** を使う (Spec FR-023)。CI 自動化は `playwright test`。
- **Rationale**: `webServer` で開発サーバを Playwright に管理させると、開発者がプロセス起動を意識せず `yarn e2e` 一発で実行できる。Constitution III (ハーネス) と整合。
- **Alternatives considered**: Vitest Browser Mode — Cookie 周りの動作が不安定。
- **Caveat**: Windows 上で `wrangler dev` を `webServer` から起動した場合の挙動は実装中に検証する。問題があれば quickstart に「別タブで `yarn dev:backend` を起動 → `playwright.config.ts` の `webServer.reuseExistingServer: true`」の fallback を記載。

---

## R11: 認証状態の起動シーケンス

- **Decision**:
  - アプリ起動時に `AuthProvider` が `GET /api/users/me` を一度叩く。
    - 200: `status: 'authenticated'` + `me: user`。
    - 401: `status: 'unauthenticated'`。
    - その他 (5xx / network): `status: 'unauthenticated'` (フォールバック) + 共通エラーバナー表示。
  - ルーティングと UI 切替:
    - `/` (TopPage): 常にカード一覧を表示。**ヒーロー領域** には認証状態に応じて (a) ニックネーム入力フォーム or (b) 「ようこそ <nickname> + 自分のこだわりへ」ボタンを差し替えて出す (Spec Clarifications Q1)。
    - `/me` (MePage): `loading` 中はスピナー、`unauthenticated` なら `/` に `history.replaceState` でリダイレクトしてヒーローの入力に誘導 (FR-003)、`authenticated` なら自分のこだわり編集 UI。
  - ニックネーム登録成功後は `AuthContext.refresh()` で `GET /api/users/me` を再取得し、authenticated に切替える。
- **Rationale**: Cookie が HttpOnly のためフロントから直接判定できない。サーバ応答が真実 (Single Source of Truth)。

---

## R12: エラーハンドリング UX (Clarifications Q3 適用)

- **Decision**:
  - すべての画面に **ページ上部固定のインラインバナー** を 1 箇所だけ持つ (`<MessageBanner />`)。役割と挙動:
    - 成功表示: `role="status"`、背景 `primaryLight`、左に成功アイコン、右に閉じるボタン。
    - エラー表示: `role="alert"`、背景は赤系の `bg-red-50`、テキスト `text-red-800`、閉じるボタン付き。
    - **自動消去はしない**。次の操作 (画面遷移 / フォーム送信 / 閉じるボタン) で消える。
  - 5xx: メッセージは「時間を置いて再度お試しください」固定。`error.message` は console にだけ出す。
  - 4xx (`VALIDATION_ERROR` / `SESSION_ALREADY_EXISTS` / `UNAUTHORIZED`): バックエンドの `error.message` をそのままバナーに表示。
  - 401 を保護 API で受けたら、`AuthContext.refresh()` を呼んで `/` リダイレクト → ヒーローの入力フォームに誘導。
  - フィールド近傍エラー / トースト UI は採用しない (Clarifications Q3)。
- **Rationale**: 1 箇所固定なら E2E セレクタが安定し、`role` 属性 1 種で screen reader 通知も成立。Constitution IV / III 双方に適合。

---

## R13: アクセシビリティ最低要件

- **Decision**:
  - すべてのインタラクションは `<button>` / `<a>` で実装。
  - ローディング状態は `role="status"` + `aria-busy="true"` の併用。
  - エラーは `role="alert"`。
  - カード裏返しは `<button aria-pressed={flipped}>` (Spec FR-011 / Clarifications Q2)。
  - フォーカスリングは Tailwind の `focus-visible:ring-2 focus-visible:ring-primary` を全 interactive 要素に。
  - 色のみに依存しない情報伝達 (エラーアイコン + 文言、未認証 CTA はテキスト + ボタン)。
  - `prefers-reduced-motion: reduce` 時の挙動は R6 / R7 の通り (Clarifications Q4)。
- **Rationale**: Spec の Assumption「WCAG 正式準拠は対象外、ただしキーボード/状態通知レベルは確保」と一致。

---

## R14: フロントの Clean Architecture 適用

- **Decision**:
  - `frontend/src/domain/` — フレームワーク非依存。`grapheme.ts`, `nickname.ts`, `kodawari-text.ts`, 型 (`user.ts`, `kodawari.ts`), `result.ts`, `api-error.ts`。Backend と **同名・同シグネチャ** にする。
  - `frontend/src/usecase/` — `register-user.ts`, `get-me.ts`, `get-my-kodawari.ts`, `upsert-my-kodawari.ts`, `delete-my-kodawari.ts`, `list-kodawari.ts`。各 Use Case は `(deps: { api: ApiClient }, input) => Promise<Result<T, ApiError>>`。React に依存しない純関数。
  - `frontend/src/infrastructure/` — `api-client.ts` (fetch ラッパ)。
  - `frontend/src/presentation/` — React コンポーネント。`pages/` (画面ルート単位)、`components/` (再利用可能 UI)、`hooks/` (`useAuth`, `useRouter` 等)、`router/` (自前ミニルータ)。
  - テスト: 各レイヤ直下 `__test__/` (Constitution と一致)。
- **Rationale**: backend と同じ階層で Constitution I を frontend にも素直に適用。

---

## R15: Backend を変更しないことの確認

- **Decision**: 003-frontend スコープでは **backend のソースを変更しない**。`specs/002-backend-api/contracts/` を契約として消費するのみ。
- **Rationale**: ユーザー指示「バックエンド API は実装済み」と Constitution の Scope Discipline。
- **Caveat**: 401 時の Cookie 削除ヘッダ (`Set-Cookie: session_token=; Max-Age=0`) は contract で「任意・推奨」。実装で frontend から JS で削除はできない (HttpOnly)。実 E2E で問題が判明したら別 PR (004) に切り出す。

---

## 解決済 NEEDS CLARIFICATION

| 質問 | 解 (本 research の参照) |
|---|---|
| ルーティングライブラリの要否 | 不要、自前 50 行未満 (R2) |
| 状態管理ライブラリの要否 | 不要、Context のみ (R3) |
| フォームライブラリの要否 | 不要、Domain で純関数バリデーション (R5) |
| 文字数計測の方式 | `Intl.Segmenter('ja')` で backend と完全一致 (R8) |
| 3D アニメーション技術 | 純 CSS、`<button>` ベース (R6 / Clarifications Q2) |
| 列数 / スクロール速度 | mobile 1 / sm 2 / lg 3 列、45〜75s ループ (R7) |
| Tailwind 導入要否 | 要 (R9)、idea/design.md 指定 |
| E2E ツール | Playwright + webServer 統合 (R10) |
| 認証状態の起動判定 | `GET /api/users/me` を起動時 1 回 (R11) |
| 未認証ユーザーの UI 配置 | `/` ヒーロー領域にインライン (R11 / Clarifications Q1) |
| エラー/成功メッセージ表示 | ページ上部固定インラインバナー (R12 / Clarifications Q3) |
| `prefers-reduced-motion` | スクロール停止 + 裏返しはアニメ無しで瞬時 (R6/R7 / Clarifications Q4) |
