---
description: "Task list for 003-frontend"
---

# Tasks: フロントエンド (こだわり登録 + 公開閲覧 UI + E2E)

**Input**: Design documents from `/specs/003-frontend/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md
**Tests**: 必須。Constitution II (Test-First) は NON-NEGOTIABLE。Domain / Use Case の Red→Green を履歴に残す。Presentation 層もコンポーネントテストを並走。

**Organization**: User Story (US1〜US4) 単位にグループ化。Phase 1〜2 完了後、各 US は概ね独立にテスト可能。

## Format

`- [ ] T### [P?] [USx?] 説明 + ファイルパス`

- [P]: 並列実行可 (別ファイル、未完了依存なし)
- [USx]: User Story phase の場合のみ
- パスは plan.md の Project Structure に従う

## Path Conventions

- Frontend: [frontend/](frontend/) workspace 配下
- Domain: `frontend/src/domain/**`
- Use Case: `frontend/src/usecase/**`
- Infrastructure: `frontend/src/infrastructure/**`
- Presentation: `frontend/src/presentation/**`
- E2E: `frontend/e2e/**`
- Tests: 各レイヤ直下 `__test__/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Tailwind / Playwright / ESLint プラグイン / SPA fallback ファイルを揃え、フロント全体の土台を作る

- [X] T001 [frontend/package.json](frontend/package.json) の devDependencies に `tailwindcss@^3.4`, `postcss@^8.4`, `autoprefixer@^10.4`, `@playwright/test@^1.49` を追加し、`scripts` に `"e2e": "playwright test"` を追記。ルートで `corepack yarn install --immutable` を実行
- [X] T002 [P] ルート [package.json](package.json) の devDependencies に `eslint-plugin-react@^7.37`, `eslint-plugin-react-hooks@^5.0` を追加し、`scripts` に `"e2e": "yarn workspace @kodawari-hub/frontend e2e"` を追記
- [X] T003 [P] [frontend/tailwind.config.ts](frontend/tailwind.config.ts) を新規作成。`content: ['./index.html', './src/**/*.{ts,tsx}']`、`theme.extend.colors` に idea/design.md のパレット (`primary: '#A31E3A'`, `primaryHover: '#8A1931'`, `primaryLight: '#F9E8EB'`, `background: '#FAFAFA'`, `surface: '#FFFFFF'`, `textPrimary: '#1A1A1A'`, `textSecondary: '#6B7280'`, `border: '#E5E7EB'`) を定義
- [X] T004 [P] [frontend/postcss.config.js](frontend/postcss.config.js) を新規作成。CommonJS で `tailwindcss` + `autoprefixer` を export
- [X] T005 [P] [frontend/src/index.css](frontend/src/index.css) を新規作成し `@tailwind base; @tailwind components; @tailwind utilities;` の 3 行を記述。[frontend/src/main.tsx](frontend/src/main.tsx) の冒頭に `import './index.css';` を追加
- [X] T006 [P] [frontend/public/_redirects](frontend/public/_redirects) を新規作成し `/*    /index.html    200` を記述 (Cloudflare Pages SPA fallback)
- [X] T007 [P] [frontend/playwright.config.ts](frontend/playwright.config.ts) を新規作成。`testDir: './e2e'`、`baseURL: 'http://127.0.0.1:5173'`、`use: { trace: 'on-first-retry' }`、`retries: process.env.CI ? 2 : 0`、`forbidOnly: !!process.env.CI`、`workers: 1` (D1 ローカル DB を直列共有するため)、`reporter: process.env.CI ? [['github'], ['html']] : 'list'`、`webServer: [{ command: 'corepack yarn workspace @kodawari-hub/backend dev', port: 8787, reuseExistingServer: !process.env.CI }, { command: 'corepack yarn workspace @kodawari-hub/frontend dev -- --port 5173', port: 5173, reuseExistingServer: !process.env.CI }]`、`globalSetup: './e2e/support/reset-db.ts'`、Chromium プロジェクトのみ。SC-004 の 95% 成功率は CI 上で「2 回までの retry 後の pass」を許容する設定を意味する
- [X] T008 [P] [eslint.config.js](eslint.config.js) の frontend ブロックに `eslint-plugin-react` + `react-hooks` を組み込み。`files: ['frontend/**/*.{ts,tsx}']` のブロックで `react/recommended` + `react-hooks/recommended` 相当のルールを適用、`settings: { react: { version: 'detect' } }` も設定。`react/react-in-jsx-scope` は off (React 19 で不要)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 全 User Story が依存する Domain / Result 型 / ApiClient / AuthContext / Router / MessageBanner シェル / 共通 UI を整える

**⚠️ CRITICAL**: 本 Phase 完了まで Phase 3 以降の US タスクは開始してはならない

### Test-First (Domain 層、Red 状態でコミット)

- [X] T009 [P] [frontend/src/domain/__test__/grapheme.test.ts](frontend/src/domain/__test__/grapheme.test.ts) を作成 (Red)。backend `backend/src/domain/__test__/grapheme.test.ts` と同じ 4+ ケース (`graphemeLength("")=0`, `"abc"=3`, `"が"=1` NFD 含む, `"👨‍👩‍👧‍👦"=1`) を `../grapheme` 経由でアサート。Red 状態で 1 コミット
- [X] T010 [P] [frontend/src/domain/__test__/nickname.test.ts](frontend/src/domain/__test__/nickname.test.ts) を作成 (Red)。`Nickname.parse` の境界 6 ケース (空 / 空白 / 1 / 20 / 21 / 絵文字 20) を網羅。Red 状態で 1 コミット
- [X] T011 [P] [frontend/src/domain/__test__/kodawari-text.test.ts](frontend/src/domain/__test__/kodawari-text.test.ts) を作成 (Red)。`KodawariText.parse` の 1 / 100 / 101 / 空白のみ / 改行を含む文字列を網羅。Red 状態で 1 コミット

### Implementation (Domain 層、Green にする)

- [X] T012 [frontend/src/domain/grapheme.ts](frontend/src/domain/grapheme.ts) を実装。`const segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' })` をモジュールスコープで 1 度生成、`graphemeLength(s: string): number` を export。T009 を Green にする
- [X] T013 [P] [frontend/src/domain/nickname.ts](frontend/src/domain/nickname.ts) を実装。`Nickname.parse(input: unknown): { ok: true; value: string } | { ok: false; code: 'VALIDATION_ERROR'; message: string }` を export。`graphemeLength` 使用、1〜20 + trim 空チェック。T010 を Green
- [X] T014 [P] [frontend/src/domain/kodawari-text.ts](frontend/src/domain/kodawari-text.ts) を実装。`Nickname` と同形式で上限 100。T011 を Green

### Domain 型 + Result / ApiError

- [X] T015 [P] [frontend/src/domain/user.ts](frontend/src/domain/user.ts) に `interface User { id: string; nickname: string }` を export
- [X] T016 [P] [frontend/src/domain/kodawari.ts](frontend/src/domain/kodawari.ts) に `interface MyKodawari { id; frontText; backText }` と `interface KodawariCard { id; nickname; frontText; backText }` を export
- [X] T017 [P] [frontend/src/domain/result.ts](frontend/src/domain/result.ts) に `type Result<T,E> = { ok: true; value: T } | { ok: false; error: E }` を export
- [X] T018 [P] [frontend/src/domain/api-error.ts](frontend/src/domain/api-error.ts) に `interface ApiError { status: number; code: string; message: string }` を export

### Infrastructure: ApiClient (Test-First)

- [X] T019 [frontend/src/infrastructure/__test__/api-client.test.ts](frontend/src/infrastructure/__test__/api-client.test.ts) を作成 (Red)。`vi.stubGlobal('fetch', ...)` でモックし、(a) 200 → `{ ok: true; value }`、(b) 400 + JSON body → `{ ok: false; error: { status: 400, code, message } }`、(c) 500 → `{ ok: false; error: { status: 500, code: 'INTERNAL_ERROR' } }`、(d) `fetch` reject → `{ status: 0, code: 'NETWORK_ERROR' }`、(e) 全リクエストで `credentials: 'include'` + `cache: 'no-store'` が指定されることを検証
- [X] T020 [frontend/src/infrastructure/api-client.ts](frontend/src/infrastructure/api-client.ts) を実装。`createApiClient(): ApiClient` を export。`get(path)` / `post(path, body)` / `put(path, body)` / `delete(path)` を `Result<T, ApiError>` で返す薄いラッパ。T019 を Green

### Presentation: 自前ルータ (Test-First)

- [X] T021 [frontend/src/presentation/router/__test__/router.test.ts](frontend/src/presentation/router/__test__/router.test.ts) を作成 (Red)。`useRouter()` フックが `pathname` を返し、`navigate(path)` で `history.pushState` + state 更新、`popstate` イベントでも state 更新することを RTL でアサート (2+ ケース)
- [X] T022 [frontend/src/presentation/router/router.ts](frontend/src/presentation/router/router.ts) を実装。`useRouter()` フック (`useSyncExternalStore` で `popstate` をリッスン) と `navigate(path)` を export。T021 を Green

### Presentation: AuthContext + MessageBanner state (Test-First)

- [X] T023 [frontend/src/presentation/hooks/__test__/auth-context.test.tsx](frontend/src/presentation/hooks/__test__/auth-context.test.tsx) を作成 (Red)。`AuthProvider` が起動時に `getMe` を 1 度呼び、200 で `authenticated`、401 で `unauthenticated` に遷移すること、`refresh()` で再取得できること、`showBanner` / `dismissBanner` が state を更新することをアサート (3+ ケース)
- [X] T024 [frontend/src/presentation/hooks/auth-context.tsx](frontend/src/presentation/hooks/auth-context.tsx) を実装。`AuthContext`, `AuthProvider`, `useAuth()` を export。内部で `getMe` Use Case を呼ぶ。Banner state (`Banner | null`) も同 Provider で管理 (Clarifications Q3)。T023 を Green

### Presentation: MessageBanner コンポーネント (Test-First)

- [X] T025 [frontend/src/presentation/components/__test__/MessageBanner.test.tsx](frontend/src/presentation/components/__test__/MessageBanner.test.tsx) を作成 (Red)。`success` 時に `role="status"`、`error` 時に `role="alert"`、`null` 時に何も描画しない、閉じるボタンで `dismissBanner` が呼ばれることをアサート (4 ケース)
- [X] T026 [frontend/src/presentation/components/MessageBanner.tsx](frontend/src/presentation/components/MessageBanner.tsx) を実装。ページ上部固定、自動消去なし、閉じるボタン付き (Clarifications Q3)。Tailwind: success は `bg-primaryLight text-textPrimary`、error は `bg-red-50 text-red-800`。T025 を Green

### App 起動シェル

- [X] T027 [frontend/src/App.tsx](frontend/src/App.tsx) を全面書き換え。`<AuthProvider>` で全体を包み、`<MessageBanner />` + `<TopBar />` + ルーティング (`/` → `<TopPage />`、`/me` → `<MePage />`、その他 → `<NotFoundPage />`) を組み立てる。`<TopBar />` / `<TopPage />` / `<MePage />` / `<NotFoundPage />` はこの時点では空の stub を `presentation/components/TopBar.tsx` / `presentation/pages/{TopPage,MePage,NotFoundPage}.tsx` に作るに留め、実装は各 US で行う
- [X] T028 [P] [frontend/src/presentation/components/LoadingIndicator.tsx](frontend/src/presentation/components/LoadingIndicator.tsx) を実装 (`role="status"` + `aria-busy="true"` + テキスト「読み込み中…」)。テストは [frontend/src/presentation/components/__test__/LoadingIndicator.test.tsx](frontend/src/presentation/components/__test__/LoadingIndicator.test.tsx) を作成 (`role="status"` が存在する 1 ケース)

**Checkpoint**: Domain / API クライアント / ルータ / 認証コンテキスト / バナー / アプリシェルが揃った状態。各 US は in-memory mock 注入でテスト可能。

---

## Phase 3: User Story 1 - 初訪問者のニックネーム登録 (Priority: P1) 🎯 MVP

**Goal**: 未認証ユーザーがトップ画面 `/` のヒーロー領域でニックネームを送信すると、セッションが発行され、Hero が「ようこそ + 自分のこだわりリンク」に切り替わる (Clarifications Q1)

**Independent Test**: 新規ブラウザで `/` を開く → ヒーローの入力欄に「やまだ」を入力 → 送信 → 「ようこそ、やまださん」表示。リロードしても同じ状態が再現される。`session_token` Cookie が保存されている

### Tests for User Story 1 (Constitution II により MUST) ⚠️

- [X] T029 [P] [US1] [frontend/src/usecase/__test__/register-user.test.ts](frontend/src/usecase/__test__/register-user.test.ts) を作成 (Red)。fake `ApiClient` 注入で「正常: 201 + user 返却」「VALIDATION_ERROR: 400 → ApiError」「SESSION_ALREADY_EXISTS: 409 → ApiError」「Nickname.parse 失敗で API 呼ばずに ApiError」4 ケース
- [X] T030 [P] [US1] [frontend/src/usecase/__test__/get-me.test.ts](frontend/src/usecase/__test__/get-me.test.ts) を作成 (Red)。「200 → user」「401 → `{ ok: true; value: null }`」「5xx → ApiError」3 ケース

### Use Case 実装 (Green)

- [X] T031 [US1] [frontend/src/usecase/register-user.ts](frontend/src/usecase/register-user.ts) を実装。先に `Nickname.parse` を呼んで失敗時は ApiError、Pass なら `api.post('/api/users', { nickname })`。T029 を Green
- [X] T032 [P] [US1] [frontend/src/usecase/get-me.ts](frontend/src/usecase/get-me.ts) を実装。`api.get('/api/users/me')` を呼び、401 を「正常な未認証 (`null`)」として返し、それ以外の error は ApiError として返す。T030 を Green

### Presentation: NicknameForm + WelcomeBox + Hero 統合 (Test-First)

- [X] T033 [US1] [frontend/src/presentation/components/__test__/NicknameForm.test.tsx](frontend/src/presentation/components/__test__/NicknameForm.test.tsx) を作成 (Red)。「空入力で送信 → API 呼ばずにフィールドエラー」「21 grapheme で送信 → フィールドエラー」「正常送信 → `registerUser` が呼ばれ、成功時に `AuthContext.refresh()` + Banner success」「409 → Banner にメッセージ + refresh()」「5xx → Banner に固定文言」5 ケース
- [X] T034 [US1] [frontend/src/presentation/components/NicknameForm.tsx](frontend/src/presentation/components/NicknameForm.tsx) を実装。`useAuth()` から `refresh` + `showBanner` を取得。`registerUser` use case を呼ぶ。フィールドエラーはフォーム下に表示、API エラーは Banner 経由。Tailwind で `idea/design.md` のパレットを使った input + submit ボタン。T033 を Green
- [X] T035 [P] [US1] [frontend/src/presentation/components/__test__/WelcomeBox.test.tsx](frontend/src/presentation/components/__test__/WelcomeBox.test.tsx) を作成 (Red)。`me.nickname` が表示されること、「自分のこだわり」リンクが `/me` に navigate することを 2 ケースで検証
- [X] T036 [P] [US1] [frontend/src/presentation/components/WelcomeBox.tsx](frontend/src/presentation/components/WelcomeBox.tsx) を実装。`useAuth()` から `me` を取り、`useRouter().navigate('/me')` を呼ぶリンク (`<button>` で良い) を出す。T035 を Green
- [X] T037 [US1] [frontend/src/presentation/components/TopBar.tsx](frontend/src/presentation/components/TopBar.tsx) を実装。タイトル「Kodawari Hub」+ 認証済みのときだけ「自分のこだわり」リンクを表示 (`useAuth()` 利用)。テスト [frontend/src/presentation/components/__test__/TopBar.test.tsx](frontend/src/presentation/components/__test__/TopBar.test.tsx) を Red→Green で同時作成 (2 ケース: 未認証時 / 認証済み時)
- [X] T038 [US1] [frontend/src/presentation/pages/TopPage.tsx](frontend/src/presentation/pages/TopPage.tsx) を「Hero 部分」だけ先に実装。`useAuth()` の `status` に応じて `<NicknameForm />` か `<WelcomeBox />` を出し分ける。カード一覧部分 (`<KodawariColumns />`) は US3 で実装するので一時的に `null` プレースホルダで良い。テスト [frontend/src/presentation/pages/__test__/TopPage.test.tsx](frontend/src/presentation/pages/__test__/TopPage.test.tsx) (Red→Green) で「unauthenticated → NicknameForm」「authenticated → WelcomeBox」2 ケース

**Checkpoint**: US1 が単独で機能。`yarn test` で新規テスト全 PASS。手動: backend dev + frontend dev を上げ、`/` で空 Cookie からニックネーム登録が成立すること。

---

## Phase 4: User Story 2 - 自分のこだわり登録 / 編集 / 削除 (Priority: P1)

**Goal**: 認証済みユーザーが `/me` で自分のこだわり (1 件) を upsert / delete できる

**Independent Test**: 認証済みブラウザで `/me` → 未登録フォーム → 入力 → 保存 → 「登録しました」 → リロードで再現 → 編集 → 「更新しました」 → 削除 → 「削除しました」+ 未登録状態

### Tests for User Story 2 ⚠️

- [X] T039 [P] [US2] [frontend/src/usecase/__test__/get-my-kodawari.test.ts](frontend/src/usecase/__test__/get-my-kodawari.test.ts) を作成 (Red)。「登録あり 200 → MyKodawari」「未登録 200 + `{kodawari:null}` → `{kodawari:null}`」「401 → ApiError UNAUTHORIZED」「5xx → ApiError」4 ケース
- [X] T040 [P] [US2] [frontend/src/usecase/__test__/upsert-my-kodawari.test.ts](frontend/src/usecase/__test__/upsert-my-kodawari.test.ts) を作成 (Red)。「201 → `{ created: true }`」「200 → `{ created: false }`」「KodawariText.parse 失敗 → API 呼ばずに ApiError」「400 → ApiError」「401 → ApiError」5 ケース
- [X] T041 [P] [US2] [frontend/src/usecase/__test__/delete-my-kodawari.test.ts](frontend/src/usecase/__test__/delete-my-kodawari.test.ts) を作成 (Red)。「204 → `{ deleted: true }`」「401 → ApiError」「5xx → ApiError」3 ケース

### Use Case 実装 (Green)

- [X] T042 [P] [US2] [frontend/src/usecase/get-my-kodawari.ts](frontend/src/usecase/get-my-kodawari.ts) を実装
- [X] T043 [P] [US2] [frontend/src/usecase/upsert-my-kodawari.ts](frontend/src/usecase/upsert-my-kodawari.ts) を実装。`KodawariText.parse(frontText)` と `KodawariText.parse(backText)` を双方 Pass しないと API は呼ばない。レスポンス `status === 201` で `created: true`
- [X] T044 [P] [US2] [frontend/src/usecase/delete-my-kodawari.ts](frontend/src/usecase/delete-my-kodawari.ts) を実装

### Presentation: MyKodawariForm + MePage (Test-First)

- [X] T045 [US2] [frontend/src/presentation/components/__test__/MyKodawariForm.test.tsx](frontend/src/presentation/components/__test__/MyKodawariForm.test.tsx) を作成 (Red)。「未登録モード: 入力 → 保存 → upsert が呼ばれる、成功で『登録しました』Banner」「編集モード: 既存値が初期表示され、変更後の保存で『更新しました』」「フィールド近傍に validation エラー」「削除ボタン: confirm 後に deleteMyKodawari → 『削除しました』」「5xx で Banner」5 ケース
- [X] T046 [US2] [frontend/src/presentation/components/MyKodawariForm.tsx](frontend/src/presentation/components/MyKodawariForm.tsx) を実装。`<textarea>` を 2 つ (front/back)、Tailwind で grapheme カウンタを横に表示 ( 任意)。`window.confirm` を削除前に呼ぶ。Banner は `useAuth().showBanner` 経由。T045 を Green
- [X] T047 [US2] [frontend/src/presentation/pages/__test__/MePage.test.tsx](frontend/src/presentation/pages/__test__/MePage.test.tsx) を作成 (Red)。「loading 中は LoadingIndicator」「unauthenticated 時に `/` へ replaceState」「authenticated + 未登録 → 未登録フォーム」「authenticated + 登録済み → 編集フォーム」「401 を保護 API で受領 → refresh で unauthenticated → `/` リダイレクト」5 ケース
- [X] T048 [US2] [frontend/src/presentation/pages/MePage.tsx](frontend/src/presentation/pages/MePage.tsx) を実装。`useAuth().status` を見て分岐 (Clarifications Q1 / FR-003)。`unauthenticated` を検出したら `useRouter().navigate('/')` を `useEffect` 内で呼ぶ (replaceState で)。`getMyKodawari` を mount 時に 1 度実行し、結果で `<MyKodawariForm />` を初期化。T047 を Green

**Checkpoint**: US2 完了。新規テスト全 PASS。手動: 認証済みで `/me` から登録 / 更新 / 削除がすべて機能。

---

## Phase 5: User Story 3 - 全こだわりランダム閲覧 + カード裏返し (Priority: P1)

**Goal**: 認証不要のトップ画面で、全こだわりカードがランダム順に複数列で自動スクロールし、クリック / Enter / Space で裏返せる (Clarifications Q2)。`prefers-reduced-motion: reduce` 時はスクロール停止 + アニメ無しで瞬時切替 (Clarifications Q4)

**Independent Test**: 2 アカウントで登録した状態で未認証ブラウザの `/` を開き、カードが複数列でランダム順に出る。Enter / Space で裏返る。OS の reduced-motion を ON にしてリロード → スクロール停止 + 裏返しが瞬時

### Tests for User Story 3 ⚠️

- [X] T049 [P] [US3] [frontend/src/usecase/__test__/list-kodawari.test.ts](frontend/src/usecase/__test__/list-kodawari.test.ts) を作成 (Red)。「200 → items[]」「0 件 → 空配列」「5xx → ApiError」3 ケース

### Use Case 実装 (Green)

- [X] T050 [US3] [frontend/src/usecase/list-kodawari.ts](frontend/src/usecase/list-kodawari.ts) を実装。`api.get('/api/kodawari')` を呼ぶだけ (limit はサーバ既定 50)。T049 を Green

### Presentation: KodawariCard (Test-First)

- [X] T051 [US3] [frontend/src/presentation/components/__test__/KodawariCard.test.tsx](frontend/src/presentation/components/__test__/KodawariCard.test.tsx) を作成 (Red)。「初期表示で frontText が見える」「クリックで `aria-pressed` が toggle し backText 表示」「Enter キーで toggle」「Space キーで toggle」「`aria-pressed` の値が `flipped` と同期」5 ケース。HTML `<button>` のネイティブ挙動に頼ること
- [X] T052 [US3] [frontend/src/presentation/components/KodawariCard.tsx](frontend/src/presentation/components/KodawariCard.tsx) を実装。ルートは `<button type="button" aria-pressed={flipped}>`。3D 変換用 CSS class (`perspective`, `preserve-3d`, `backface-visibility`) を Tailwind の任意値 (`[transform-style:preserve-3d]` 等) または `frontend/src/index.css` のカスタム CSS で定義。`@media (prefers-reduced-motion: reduce)` で `transition: none` を上書き (Clarifications Q4)。T051 を Green

### Presentation: KodawariColumns (Test-First)

- [X] T053 [US3] [frontend/src/presentation/components/__test__/KodawariColumns.test.tsx](frontend/src/presentation/components/__test__/KodawariColumns.test.tsx) を作成 (Red)。「items を渡すと全件描画される」「items.length === 0 で EmptyState 表示」「列ごとに CSS class で速度 / 方向が変えられている」3 ケース
- [X] T054 [US3] [frontend/src/presentation/components/KodawariColumns.tsx](frontend/src/presentation/components/KodawariColumns.tsx) を実装。Tailwind の `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` で列分割。各列は `items` をラウンドロビンで割り当て、配列を 2 回連結して `animation: scroll-col-up/down 45s〜75s linear infinite` を適用 (列ごとに方向 / 速度を変える)。`frontend/src/index.css` に `@keyframes scroll-col-up` / `scroll-col-down` を定義し、`@media (prefers-reduced-motion: reduce)` で `animation: none` (Clarifications Q4)。T053 を Green
- [X] T055 [P] [US3] [frontend/src/presentation/components/EmptyState.tsx](frontend/src/presentation/components/EmptyState.tsx) を実装。FR-012 の文言「まだこだわりが登録されていません」+ 未認証なら登録 CTA / 認証済みなら「自分のこだわり」リンクを `useAuth()` の status で出し分け。テスト [frontend/src/presentation/components/__test__/EmptyState.test.tsx](frontend/src/presentation/components/__test__/EmptyState.test.tsx) を Red→Green で同時 (2 ケース)

### TopPage への組込み

- [X] T056 [US3] [frontend/src/presentation/pages/TopPage.tsx](frontend/src/presentation/pages/TopPage.tsx) に `<KodawariColumns />` を組み込む。`useEffect` で `listKodawari` を 1 度呼び、loading / loaded / empty / error の state machine で `<LoadingIndicator />` / `<KodawariColumns items />` / `<EmptyState />` / 「再読込」ボタン付きエラー表示を切替える。[frontend/src/presentation/pages/__test__/TopPage.test.tsx](frontend/src/presentation/pages/__test__/TopPage.test.tsx) にも 3 ケース (loaded / empty / error) を Red→Green で追加

**Checkpoint**: US3 完了。新規テスト全 PASS。手動: 未認証ブラウザで `/` のカードが複数列スクロール、裏返しが Enter / Space で機能、reduced-motion で停止。

---

## Phase 6: User Story 4 - フロント実装の自動 E2E 検証 (Priority: P1)

**Goal**: US1〜US3 の主要動線を実ブラウザ (Playwright) で自動回帰検証する。CI で `corepack yarn e2e` が exit 0

**Independent Test**: クリーンな D1 ローカル DB から `corepack yarn workspace @kodawari-hub/frontend e2e` を実行し、auth / my-kodawari / browse の 3 spec がすべて pass

### E2E 基盤

- [X] T057 [US4] [frontend/e2e/support/reset-db.ts](frontend/e2e/support/reset-db.ts) を実装。Playwright `globalSetup` から `spawnSync('corepack', ['yarn','workspace','@kodawari-hub/backend','exec','wrangler','d1','execute','kodawari-hub-db','--local','--command','DELETE FROM kodawari; DELETE FROM users;'], { stdio: 'inherit' })` を実行。失敗時は `throw` で setup 失敗にする
- [X] T058 [P] [US4] [frontend/e2e/support/fixtures.ts](frontend/e2e/support/fixtures.ts) を実装。`test.extend` で「指定ニックネームで登録済みのページ (`registeredPage`)」を生成する fixture を提供 (`POST /api/users` 経由で Cookie を取得した状態の `Page` を返す)
- [X] T059 [P] [US4] [frontend/e2e/tsconfig.json](frontend/e2e/tsconfig.json) を作成 (任意)。`extends: '../tsconfig.json'`, `include: ['./**/*.ts', '../playwright.config.ts']`、jsx を `react-jsx` から `preserve` 等に変えてビルドエラーを避ける (frontend tsconfig が厳しすぎる場合のみ)

### E2E スペック

- [X] T060 [US4] [frontend/e2e/auth.spec.ts](frontend/e2e/auth.spec.ts) を実装。シナリオ:
  - (a) 空 Cookie で `/` を開く → ヒーローのニックネーム入力に `テストユーザー` を入れて送信 → Banner success 表示 → ヒーローが WelcomeBox に切替 → リロードで状態維持
  - (b) 空ニックネーム送信 → フィールドエラー表示 + API 未呼出 (request listener で確認)
  - (c) 認証済みで再度 `POST /api/users` 相当を実行 (新 Cookie で登録済みの後、同 context で再送信) → Banner に SESSION_ALREADY_EXISTS
  - (d) 空 Cookie で `/` 訪問 → マウスを使わず Tab キーで NicknameForm に focus → 文字入力 → Tab で送信ボタン → Enter 押下 → 登録成功 (Banner success まで観測)、各 focus 可能要素に視認可能な focus ring (computed style で `outline` または `box-shadow` が non-default) が出ることを検証 (FR-021 / SC-005)
- [X] T061 [P] [US4] [frontend/e2e/my-kodawari.spec.ts](frontend/e2e/my-kodawari.spec.ts) を実装。`registeredPage` fixture を用いて:
  - (a) `/me` 訪問 → 未登録フォーム表示
  - (b) `frontText` / `backText` を入力 → 保存 → Banner「登録しました」 → リロードで再現
  - (c) `frontText` 編集 → 保存 → Banner「更新しました」
  - (d) 削除ボタン → `page.on('dialog')` で `confirm` を accept → Banner「削除しました」 → フォームが未登録状態へ
  - (e) 未認証で `/me` を直接開く → `/` にリダイレクト
  - (f) MePage 認証済みで、マウスを使わず Tab キーのみで `frontText` / `backText` / 保存ボタン / 削除ボタンに順次 focus が当たり、Enter で保存、Space で削除ボタンを activate (`page.on('dialog')` で confirm を accept) → Banner「削除しました」までキーボードのみで完遂できることを検証 (FR-021 / SC-005)
- [X] T062 [P] [US4] [frontend/e2e/browse.spec.ts](frontend/e2e/browse.spec.ts) を実装。`reset-db` 後に複数アカウントで登録するヘルパを使い:
  - (a) 未認証で `/` を開く → カードが複数列描画される (`getByRole('button', { pressed: false })` が複数件)
  - (b) 任意のカードを Enter キーで裏返し → `aria-pressed="true"` になる、`backText` が表示される
  - (c) Space キーでも同様 (別カード)
  - (d) `context.emulateMedia({ reducedMotion: 'reduce' })` してリロード → 裏返しが瞬時 (transition: none が効いていることを computed style で検証、または transition-duration が 0 になっていることを確認)、列が静的 (`animation` が `none`)
  - (e) viewport を 360×640 (モバイル) と 1280×800 (デスクトップ) に切替えてそれぞれリロード → モバイルでは `grid-cols-1` 相当 (列数 1)、デスクトップでは `grid-cols-3` 相当 (列数 3) でカードが描画され、トップバー / ヒーロー / カード一覧が viewport をはみ出さない (`page.locator('main').boundingBox()` の width が viewport width 以下) ことを検証 (FR-020 / SC-006)

**Checkpoint**: US4 完了。`corepack yarn workspace @kodawari-hub/frontend e2e` が exit 0。

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: CI 統合・ドキュメント補完・最終ハーネス確認

- [X] T063 [.github/workflows/ci.yml](.github/workflows/ci.yml) に build + E2E ステップを追加 (同 `ci` ジョブ内 step として連結)。Playwright のブラウザバイナリは `actions/cache@v4` で `~/.cache/ms-playwright` をキャッシュし、cache miss 時のみ `corepack yarn workspace @kodawari-hub/frontend exec playwright install --with-deps chromium`。実行順は **`lint` → `test` → `build` (= `corepack yarn workspace @kodawari-hub/frontend build`) → `e2e`** (FR-024)。各 step は前段が失敗したら以降を実行しない (`if: success()` または fail-fast 既定挙動)
- [X] T064 [P] [README.md](README.md) の「Run」節 (もしくは新設) に「フロント開発 (`yarn dev:frontend` + `yarn dev:backend`)」「単体テスト (`yarn test`)」「E2E (`yarn e2e`)」の手順を追記し、[specs/003-frontend/quickstart.md](specs/003-frontend/quickstart.md) を参照リンクとして併記
- [X] T065 [P] git log で Domain (`grapheme` / `nickname` / `kodawari-text`) と Use Case 6 件の Red→Green が **2 コミットずつ** 並んでいることを `git log --oneline frontend/src/domain frontend/src/usecase` で確認 (Constitution II 証跡)
- [X] T065a [P] フロント全画面のキーボード網羅手動チェックリスト [specs/003-frontend/checklists/keyboard.md](specs/003-frontend/checklists/keyboard.md) を作成し、TopPage / MePage / NicknameForm / MyKodawariForm / KodawariCard の主要操作を Tab / Shift+Tab / Enter / Space / Esc のみで完遂できることを確認するチェックポイントを列挙 (SC-005 の手動検証経路)
- [X] T066 final: ルートで `corepack yarn lint && corepack yarn test && corepack yarn workspace @kodawari-hub/frontend build && corepack yarn e2e` を実行、4 つすべて exit 0。テスト件数が 002 完了時点比で 25 件以上増えていることを確認 (Domain 3 + Use Case 6 + Component 8+ 程度を想定)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 即時開始可
- **Phase 2 (Foundational)**: Phase 1 完了後。全 US を block
- **Phase 3 (US1)**: Phase 2 完了後 (MVP)
- **Phase 4 (US2)**: Phase 2 完了後。実務上は US1 完了後の方が手動検証が楽 (Cookie が手元にある)
- **Phase 5 (US3)**: Phase 2 完了後。`TopPage.tsx` が US1 で部分実装されるため、US1 完了後の追加実装が安全
- **Phase 6 (US4 / E2E)**: US1〜US3 すべて完了後 (実ブラウザでの結合検証のため)
- **Phase 7 (Polish)**: 全 US 完了後

### User Story Dependencies

- **US1**: Phase 2 完了で開始可。他 US に依存しない
- **US2**: Phase 2 完了で開始可。US1 完了後にやる方が楽
- **US3**: Phase 2 完了で開始可だが、`TopPage.tsx` が US1 でも編集対象になるためファイル競合を避けるなら US1 完了後
- **US4**: US1〜US3 のフロント実装が動くことが前提

### Within Each Story (Test-First 厳守)

- Domain / Use Case の **Red コミット → Green コミット** を 2 段で残す (Constitution II)
- Use Case → Component → Page wiring の順
- `it.skip` / `test.todo` の常用は禁止

### Parallel Opportunities

- **Phase 1**: T002〜T008 はほぼ別ファイルで並列可
- **Phase 2**: T009 / T010 / T011 (Domain Red テスト)、T013 / T014 (Domain 実装、別ファイル)、T015 / T016 / T017 / T018 (型のみ) は並列可
- **Phase 3**: T029 / T030 (US1 use case test)、T032 (get-me impl) は T031 と並列可、T035 / T036 (WelcomeBox) は T033 / T034 (NicknameForm) と並列可
- **Phase 4**: T039 / T040 / T041 (US2 use case test ×3)、T042 / T043 / T044 (Use Case impl ×3) は並列可
- **Phase 5**: T055 (EmptyState) は T051〜T054 と並列可
- **Phase 6**: T060 / T061 / T062 (E2E spec ×3) は別ファイルなので並列可だが `webServer` が共有なので 1 ワーカ推奨
- **Phase 7**: T063 / T064 / T065 は並列可

---

## Parallel Example: Phase 2 (Domain)

```text
T009 (grapheme test, Red)     ─┐
T010 (nickname test, Red)     ─┤
T011 (kodawari-text test, Red)─┤  並列実行可
T015 (user.ts 型)              ─┤
T016 (kodawari.ts 型)          ─┤
T017 (result.ts 型)            ─┤
T018 (api-error.ts 型)         ─┘
```

```text
T012 (grapheme impl)           ← T009 完了後
T013 (nickname impl)           ← T010 完了後 (T012 にも依存)
T014 (kodawari-text impl)      ← T011 完了後 (T012 にも依存)
```

---

## Implementation Strategy

### MVP First (US1 のみ)

1. Phase 1 完了
2. Phase 2 完了 (Foundational)
3. Phase 3 (US1) 完了 → ニックネーム登録経路が立つ
4. **STOP & VALIDATE**: 手動で `/` のヒーロー入力 → Cookie 発行 → WelcomeBox 切替を確認
5. ここで PR を区切るのも選択肢 (003a としてマージ → 003b で US2/US3/US4)

### Incremental Delivery

1. MVP (US1) 後、US2 追加 → こだわり個人 CRUD 完成
2. US3 追加 → 公開閲覧完成
3. US4 (E2E) 追加 → 回帰検証ハーネス確立
4. Polish で CI 統合 / README / quickstart 整備、PR レビュー

### Solo Developer Strategy

- Phase 1 + 2 を 1 イテレーション
- Phase 3 (US1) で「Red→Green→Wire→手動確認」サイクルを 1 周
- Phase 4 / 5 で同じサイクルを繰り返す
- Phase 6 (E2E) を別イテレーション (CI とのすり合わせがあるので分ける)
- Phase 7 を最終 PR で仕上げる

---

## Notes

- Constitution II の Red→Green を、Domain 3 件 + Use Case 6 件の **各々で 2 コミット** に分解する (tasks.md 上は 1 タスク = 1 ファイルだが、コミット境界は Red と Green で必ず分ける)
- Lint / Test / E2E はサブエージェントで実行し、結果は CLAUDE.md 既定の `ERROR / WHY / FIX / EXAMPLE` で主スレッドに返す
- D1 を扱う `wrangler d1 ...` 系コマンドは AI ではなく原則ユーザーが実行する。ただし E2E の `globalSetup` は CI と開発者ローカル双方で自動実行されるため例外 (T057)
- Domain / Use Case は React / Vite ランタイムに依存しない (Constitution I)。`Intl.Segmenter` は標準 Web 機能のため Domain 利用 OK
- Component テスト (`*.test.tsx`) は jsdom 上で React Testing Library を使う。Playwright と Vitest のファイル分離 (`src/**` vs `e2e/**`) を厳守
- 本 003 スコープでは **backend のソースを変更しない**。Cookie 失効後の `Set-Cookie` Max-Age=0 は backend 側の任意挙動として尊重 (R15 / Caveat)
