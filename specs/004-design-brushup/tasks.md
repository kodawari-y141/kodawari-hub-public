---

description: "Task list for 004 design brushup"
---

# Tasks: フロントエンドデザインブラッシュアップ

**Input**: Design documents from `/specs/004-design-brushup/`
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/list-kodawari.openapi.yaml](./contracts/list-kodawari.openapi.yaml), [quickstart.md](./quickstart.md)

**Tests**: 必須。Constitution II（Test-First, NON-NEGOTIABLE）に従い、Domain / UseCase / 新規 React コンポーネントは Vitest テストを Red 状態で先に書いてから実装する。E2E (Playwright) は対応する UI が出来た直後に更新する。

**Organization**: 4 ユーザーストーリー（US1 ヒーロー / US2 カードグリッド + ページネーション / US3 自分のこだわり / US4 トップバー）ごとにフェーズを分け、独立に検証・デモ可能な構成にする。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 別ファイルで先行依存なしのため並列実行可
- **[Story]**: US1〜US4 のいずれかに紐づくフェーズタスクのみ付与
- パスは原則として `frontend/` または `backend/` からの相対

## Path Conventions

- Web app: `frontend/src/...` と `backend/src/...`（Yarn workspaces モノレポ）
- テストは各モジュール直下の `__test__/` 配下

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: デザイントークン基盤と Noto Sans JP 配信を整える。これが揃わないと新ビジュアルのどの作業も着手できない。

- [X] T001 [P] `frontend/package.json` に `@fontsource/noto-sans-jp` を追加し、`yarn install` で lockfile を更新する
- [X] T002 [P] `frontend/tailwind.config.ts` のカラーパレットを Memphis × Liquid Glass 用に刷新する：`primary` は `#A31E3A` 踏襲、新規に `background: '#f1e8d8'`, `surface` 系のクリーム諧調、`textPrimary: '#231e1c'`, `textSecondary` を追加。`fontFamily.sans` に `'Noto Sans JP', system-ui, sans-serif` を設定。`boxShadow` にガラス調用の合成シャドウ（光沢ハイライト + 落ち影）を追加
- [X] T003 `frontend/src/index.css` を刷新する：(a) 既存の `.scroll-col` / `.scroll-col-reverse` / `@keyframes scroll-col-up` / `@keyframes scroll-col-down` を削除、(b) `@import '@fontsource/noto-sans-jp/japanese-400.css'` 等で必要ウェイト（400/700/900）を `font-display: swap` 付きで読込、(c) `.kh-glass` 等のガラス用ユーティリティ（`backdrop-filter: blur(20px) saturate(1.4)` + `@supports not (backdrop-filter)` フォールバック）を追加、(d) `.card-3d-*` の reduced-motion ブロックを残しつつ「装飾モチーフの自動モーション停止」「フリップ瞬時化」のコメントと集約コメントを追加（R9）

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 全ストーリーで共有する Liquid Glass コンテナと Memphis 装飾モチーフのパーツを揃える。US1〜US4 はこれらを組合せて画面を組み立てるため、本フェーズが完了するまでストーリー実装に着手できない。

**⚠️ CRITICAL**: 本フェーズ未完了の間、US1〜US4 のいずれも開始不可。

- [X] T004 [P] Vitest（Red）：`frontend/src/presentation/components/__test__/GlassPanel.test.tsx` を作成。`children` を内包すること、`role` などのアクセシビリティ属性を付与しないこと（純粋なスタイラーであること）、`theme` prop で `light` / `tinted` / `deep` の差し替えができることを検証
- [X] T005 [GREEN] `frontend/src/presentation/components/GlassPanel.tsx` を実装し T004 をパスさせる。実装は `kodawari-atoms.jsx` の `GlassSurface` を React+TS+Tailwind 流に書き直したもの
- [X] T006 [P] Vitest（Red）：`frontend/src/presentation/components/MemphisMotifs/__test__/motifs.test.tsx` を作成。9 種すべて (`MotifDisc` / `MotifHalfCircle` / `MotifRing` / `MotifPlus` / `MotifDiamond` / `MotifSquiggle` / `MotifZigzag` / `MotifTriangle` / `MotifGrid`) について：(1) SVG 要素がレンダリングされる、(2) `aria-hidden="true"` が付与される、(3) `color` / `size` / `rotate` Props が反映される、ことを検証
- [X] T007 [GREEN] `frontend/src/presentation/components/MemphisMotifs/` 配下に 9 個の motif コンポーネントと `index.ts` を実装し T006 をパスさせる。SVG パスは `idea/design-brushup/design-mock/memphis-motifs.jsx` を踏襲

**Checkpoint**: Glass + Motif 部品が揃い、US1〜US4 を並列実装できる状態になる。

---

## Phase 3: User Story 1 - 訪問者が新ビジュアルのトップ画面で世界観に惹き込まれる (Priority: P1) 🎯 MVP

**Goal**: トップページのヒーロー領域（ブランドワードマーク + 大型スローガン + フロストガラスのニックネームフォーム + 装飾モチーフ）を新ビジュアルへ刷新する。カード一覧領域は US2 までは旧実装（KodawariColumns）が残り得るが、最低限ヒーローのみで Story 単独デプロイ可能にする。

**Independent Test**: 未ログインで `/` を開き、ファーストビューに大型スローガン・装飾モチーフ・ガラス調ニックネームフォーム・「はじめる」ボタンが視認でき、ニックネーム入力 → 「はじめる」で登録 API が呼ばれログイン状態に遷移すること。

### Tests for User Story 1（Red を先に）

- [X] T008 [P] [US1] Vitest（Red）：`frontend/src/presentation/components/__test__/HeroSection.test.tsx` — スローガン中に「こだわり」「カチ」がブランド色で含まれること、ニックネーム入力 `<input>` と「はじめる」ボタンが存在すること、`role="form"` ないし `<form>` 要素が GlassPanel で包まれること
- [X] T009 [P] [US1] Vitest（Red）：`frontend/src/presentation/components/__test__/AtelierBackground.test.tsx` — 描画される SVG モチーフ数が `density='medium'` で N 個以上、すべて `aria-hidden="true"` であること、`density='low'` で N より少ない数になることを検証
- [X] T010 [P] [US1] Vitest（Red）：`frontend/src/presentation/components/__test__/NicknameForm.test.tsx`（既存テスト改修可）— 新意匠でも従来どおりラベル「ニックネーム」、送信ボタン名「はじめる」、サブミットで `registerUser` が呼ばれることを検証（既存テストがラベル/ロール参照のため改修なしで GREEN）

### Implementation for User Story 1

- [X] T011 [US1] `frontend/src/presentation/components/HeroSection.tsx` を新規実装し T008 をパスさせる。スローガン部分は `kodawari-atelier.jsx` の `<h1>` を React/TS で書き直し、フォーム部分は既存 `NicknameForm` ないし `WelcomeBox` を GlassPanel で包んで配置。レイアウトは `grid-cols-1` / `md:grid-cols-[1.35fr_1fr]` の 2 カラム
- [X] T012 [US1] `frontend/src/presentation/components/AtelierBackground.tsx` を新規実装し T009 をパスさせる。density Props（`low` / `medium` / `high`）でモチーフの配置数を分岐させる。すべての装飾は `aria-hidden="true"`
- [X] T013 [US1] `frontend/src/presentation/components/NicknameForm.tsx` を新意匠に刷新（GlassPanel 前提のシンプルなフォーム表示、Tailwind の新パレットを参照）。既存の機能（バリデーション、送信ハンドラ）は変更しない。T010 を維持
- [X] T014 [US1] `frontend/src/presentation/components/WelcomeBox.tsx` を新タイポ・新カラーへ刷新（テキストとボタンの装い）。機能挙動は不変
- [X] T015 [US1] `frontend/src/presentation/pages/TopPage.tsx` を更新：旧 `<section data-testid="hero">` の中身を `HeroSection` + `AtelierBackground` 構成へ置換。`<section data-testid="kodawari-list">` 部分は US2 でリプレイスするためいったん既存 `KodawariColumns` のままにする（または旧 hero の見た目を保ったまま下にレンダリング）
- [X] T016 [US1] Playwright E2E（既存 `frontend/e2e/auth.spec.ts`）が新ヒーローでも通ることを確認する。セレクタ（`getByLabel('ニックネーム')` / `getByRole('button', { name: 'はじめる' })` / `'ようこそ、X さん'` / `focus-visible` リング）はいずれも温存されているため、ラベル/ロール参照ベースのまま修正不要。Playwright 実行は Phase 7 T052 で一括

**Checkpoint**: ファーストビューが新ビジュアルへ刷新され、未ログイン → ログインのフローが既存どおり動く。US2 未着手でも Story としては独立にデモ可能。

---

## Phase 4: User Story 2 - こだわりカードが「めくりたくなる」表現で並ぶ (Priority: P1)

**Goal**: 自動スクロールカラム廃止 → 静的レスポンシブグリッド + 「もっと見る」ページネーション + atelier 意匠カードへの刷新。バックエンドの `GET /api/kodawari` を `?offset` / `total` 対応へ拡張する。

**Independent Test**: トップページのカード一覧領域に新意匠のカードが静的グリッドで並び、初期件数（既定 12）の下に「もっと見る」が表示される。押下で次ページが追記され、全件取得後に消える。各カードをクリックで 3D フリップ、表/裏が読める。

### Backend Tests for User Story 2（Red を先に）

- [X] T017 [P] [US2] Vitest（Red）：`backend/src/usecase/__test__/list-kodawari.test.ts` を拡張。(a) `offset` 未指定で 0 扱い、(b) `offset=10` で先頭 10 件をスキップ、(c) `offset=` 非数値で `VALIDATION_ERROR`、(d) `offset=-1` で `VALIDATION_ERROR`、(e) `offset` が `total` を超えても items=[] / total を返す、(f) レスポンスに `total: number` が含まれる、(g) 並び順が `createdAt DESC, id DESC` で安定（同一テスト 2 回呼出で同じ id 列）、(h) `limit` の既存ルール（1〜50 クランプ、不正値で VALIDATION_ERROR）が壊れていない
- [X] T018 [P] [US2] Vitest（Red）：`backend/src/presentation/__test__/kodawari-route.test.ts` を拡張。`GET /api/kodawari?offset=10&limit=5` で `{ items, total }` を 200 で返す、`?offset=abc` で 400 / VALIDATION_ERROR、`?offset=-1` で 400 / VALIDATION_ERROR を返すケースを追加

### Backend Implementation for User Story 2

- [X] T019 [US2] `backend/src/domain/repositories.ts` を改修：`KodawariRepository.listRandom` を削除し、`list(input: { offset: number; limit: number }): Promise<{ items: ReadonlyArray<KodawariListItem>; total: number }>` を追加（[data-model.md §2](./data-model.md) 参照）
- [X] T020 [US2] `backend/src/infrastructure/in-memory-repositories.ts` を改修：`listRandom` を削除し、`list({ offset, limit })` を実装。内部配列を `createdAt DESC, id DESC` でソート→`slice(offset, offset+limit)`→`total: arr.length` を返す
- [X] T021 [US2] `backend/src/infrastructure/d1-kodawari-repository.ts` を改修：`listRandom` を削除し、`list({ offset, limit })` を実装。SQL は `ORDER BY k.created_at DESC, k.id DESC LIMIT ? OFFSET ?` の items 取得と `SELECT COUNT(*) FROM kodawari` の total 取得を並列実行（`Promise.all`）
- [X] T022 [US2] `backend/src/usecase/list-kodawari.ts` を改修：`ListKodawariInput` に `offset: unknown` を追加し、既存の `limit` 検証ロジックを踏襲して `offset` を「未指定→0、数値→`Math.floor`、非有限/負数→ VALIDATION_ERROR」で検証。`deps.kodawariRepo.list({ offset, limit })` を呼出し、`{ ok: true, items, total }` を返す。T017 をパス
- [X] T023 [US2] `backend/src/presentation/kodawari-route.ts` を改修：`GET /kodawari` で `c.req.query('offset')` を取り出し、`Number()` 変換（既存 `limit` と対称）。UseCase の戻り値の `items` と `total` をそのまま `c.json` する。T018 をパス

### Frontend Tests for User Story 2（Red を先に）

- [X] T024 [P] [US2] Vitest（Red）：`frontend/src/usecase/__test__/list-kodawari.test.ts` を拡張。`listKodawari({ api }, { offset: 12, limit: 12 })` でクエリ文字列が `?offset=12&limit=12` で送信されること、レスポンスに `total` が含まれること、未指定時は `?` 付与なしまたはデフォルト値で動くこと
- [X] T025 [P] [US2] Vitest（Red）：`frontend/src/presentation/components/__test__/KodawariCard.test.tsx`（既存改修）— 新 atelier 意匠でも `<button aria-pressed>` で `frontText` 表示、クリックで `aria-pressed="true"` に切替、`backText` と `nickname` が裏面に出ることを検証。**追加で FR-012**：`<button>` 要素に Tailwind の `hover:shadow-*` 系クラス（影が変化するシャドウユーティリティ）と `focus-visible:ring-*`（フォーカスリング）が付与されていることを `getAttribute('class')` ベースで検証
- [X] T026 [P] [US2] Vitest（Red）：`frontend/src/presentation/components/__test__/LoadMoreButton.test.tsx` — (a) `hasMore=false` で `null` レンダ、(b) `loading=true` で `disabled` 属性 + ロード表示、(c) `onClick` がクリックで呼ばれる、(d) `error` Props 付与時に `role="alert"` で再試行ボタンが出る
- [X] T027 [P] [US2] Vitest（Red）：`frontend/src/presentation/components/__test__/KodawariGrid.test.tsx` — (a) `items=[]` で `EmptyState` 描画、(b) `items.length=12` で 12 個の `KodawariCard` がレンダ、(c) Tailwind クラスとして `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` を含む

### Frontend Implementation for User Story 2

- [X] T028 [US2] `frontend/src/usecase/list-kodawari.ts` を改修：`ListKodawariParams { offset?: number; limit?: number }` を受け取り、API クライアントの GET 呼出時にクエリ文字列を組み立てる。返却型に `total: number` を追加。T024 をパス
- [X] T029 [US2] `frontend/src/presentation/components/KodawariCard.tsx` を atelier 意匠へ書き直す：表面（クリーム + 落ち影）/ 裏面（黒系 + クリーム文字）、`<button aria-pressed>` と toggle ロジックは維持。Tailwind の新トークンと `card-3d-*` クラスを使う。**FR-012 対応**：`hover:shadow-{lg/xl}` または独自の `hover:shadow-card-hover` で「影の濃さ/オフセット」を変える、`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary` でキーボードフォーカス時の可視リングを付与。T025 をパス
- [X] T030 [US2] `frontend/src/presentation/components/LoadMoreButton.tsx` を新規実装。Props `{ onClick, loading, hasMore, error?, total?, loaded? }`。ガラス調ボタン or 黒系ボタンのいずれか、ローディング表示・エラー時の再試行を含む。T026 をパス
- [X] T031 [US2] `frontend/src/presentation/components/KodawariGrid.tsx` を新規実装。`{ items: KodawariCard[] }` を受け取り、`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` の静的グリッドで描画。2 列以上のとき偶数番目に `translateY(12px)` 装飾オフセット（CSS 側の `@media (min-width: 640px)` で制御）。空のときは `EmptyState` を描画。T027 をパス
- [X] T032 [US2] `frontend/src/presentation/hooks/use-kodawari-list.ts` を新規実装。state は `{ items, total, offset, status: 'idle' | 'loading' | 'loaded' | 'error', error? }`。`loadInitial()` / `loadMore()` を提供。`hasMore = offset + items.length < total` を派生値で公開
- [X] T033 [US2] `frontend/src/presentation/pages/TopPage.tsx` を更新：旧 `KodawariColumns` レンダ部分を `use-kodawari-list` + `KodawariGrid` + `LoadMoreButton` の構成へ置換。`HeroSection`（US1 で導入済）と組合せる
- [X] T034 [US2] `frontend/src/presentation/components/KodawariColumns.tsx` を削除する。`frontend/src/presentation/components/__test__/` 内の関連テストも削除
- [X] T035 [US2] `frontend/src/index.css` の `.scroll-col*` 関連クラスが Phase 1 T003 で既に消えていることを確認（残っていれば本タスクで除去）

### E2E for User Story 2

- [X] T036 [US2] `frontend/e2e/browse.spec.ts` を改修：(a) 「reload changes order at least once across 5 reloads」テストを削除、(b) 「もっと見る」ボタンの押下で追加カードが現れる、(c) 全件取得後にボタンが消える / 終端表示に切り替わる、(d) `aria-pressed` フリップと Enter/Space 起動・reduced-motion 検証・レスポンシブ検証は維持

**Checkpoint**: トップページ全体が新ビジュアルへ刷新され、ページネーション込みで動く。US1 + US2 が揃って MVP の中核が完成。

---

## Phase 5: User Story 3 - 「自分のこだわり」管理画面も同じ世界観で揃う (Priority: P2)

**Goal**: `/me` 画面のフォーム・空状態・メッセージ表示を新ビジュアル（GlassPanel + 新カラー + 新タイポ）に揃える。登録・編集・削除の機能挙動は変えない。

**Independent Test**: ログイン状態で `/me` を開き、フォームが GlassPanel 内に新タイポ・新カラーで表示され、登録 → 編集 → 削除がトーストや確認ダイアログ込みで既存どおり動く。

### Tests for User Story 3（Red を先に）

- [X] T037 [P] [US3] Vitest（Red）：`frontend/src/presentation/components/__test__/MyKodawariForm.test.tsx`（既存改修）— ラベル「表のこだわり」「裏のこだわり」、保存ボタン、削除ボタン、確認ダイアログを含むことを既存どおり検証。新たに GlassPanel ラッパー（`kh-glass` クラスを `closest()` で辿れること）を検証
- [X] T038 [P] [US3] Vitest（Red）：`frontend/src/presentation/components/__test__/EmptyState.test.tsx` — 既存テスト（unauth/authed の文言）が新意匠でも GREEN を維持（label/role/text セレクタ温存のため改修不要）
- [X] T039 [P] [US3] Vitest（Red）：`frontend/src/presentation/components/__test__/MessageBanner.test.tsx` — 既存テスト（`role="status"`/`role="alert"`/dismiss）が新意匠でも GREEN を維持（改修不要）

### Implementation for User Story 3

- [X] T040 [US3] `frontend/src/presentation/components/MyKodawariForm.tsx` を新意匠に刷新。フォーム全体を GlassPanel で包み、入力欄・ボタンに Tailwind 新トークンを適用。機能挙動・バリデーション・送信ハンドラは不変。T037 をパス
- [X] T041 [US3] `frontend/src/presentation/components/EmptyState.tsx` を新意匠に刷新（クリーム背景 + 1 種以上の装飾モチーフ + 親しみやすいメッセージ）。T038 をパス
- [X] T042 [US3] `frontend/src/presentation/components/MessageBanner.tsx` を新意匠（フロストガラス調の通知 + 新カラー）に刷新。`role` 属性とアクセシビリティ要件は不変。T039 をパス
- [X] T043 [US3] `frontend/src/presentation/pages/MePage.tsx` を新ヘッダー構成（ヒーローまでは行かないが、ページタイトルとイントロを新タイポで）に微調整。装飾モチーフを淡く配置可（任意）
- [X] T044 [US3] Playwright E2E（`frontend/e2e/my-kodawari.spec.ts`）のセレクタ（`getByLabel('表のこだわり (1〜100 文字)')` / `getByRole('button', { name: '保存する' })` / `getByRole('status').filter({ hasText: '登録しました' })` / `toHaveValue` 等）はすべて新意匠でも温存されているため修正不要。Playwright 実行は Phase 7 T052 で一括

**Checkpoint**: `/me` がトップページと同じ世界観に揃い、機能テスト（登録 / 更新 / 削除 / 削除確認）がすべて緑のまま。

---

## Phase 6: User Story 4 - 共通トップバーが新世界観のナビゲーションになる (Priority: P3)

**Goal**: 全画面共通の `TopBar` を新ワードマーク（「Kodawari · Hub」、ブランド色アクセント）と新タイポへ刷新する。

**Independent Test**: 任意のページの上部にワードマーク + ナビ要素が新意匠で描画され、リンク遷移が既存どおり動く。

### Tests for User Story 4（Red を先に）

- [X] T045 [P] [US4] Vitest（Red）：`frontend/src/presentation/components/__test__/TopBar.test.tsx`（既存改修）— ワードマーク文字列「Kodawari」「Hub」「·」を含み、中点（`data-testid="brand-dot"`）がブランド色クラス `text-primary` を持つことを検証。既存の未認証/認証時のナビ表示テストは温存

### Implementation for User Story 4

- [X] T046 [US4] `frontend/src/presentation/components/TopBar.tsx` を新意匠（新ワードマーク「Kodawari · Hub」+ `kh-glass` 背景 + 新タイポ + 新トークン適用ナビボタン）に刷新。機能挙動は不変。T045 をパス

**Checkpoint**: 全画面のトップバーが新世界観に揃い、ナビゲーション機能が壊れていない。

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: 副次的コンポーネントの統一感、品質確認、ドキュメント整合。

- [X] T047 [P] `frontend/src/presentation/components/LoadingIndicator.tsx` を新カラートークンへ刷新（font-sans + textSecondary）。既存テストの role="status" / aria-busy は維持
- [X] T048 [P] `frontend/src/presentation/pages/NotFoundPage.tsx` を新意匠に微調整（Squiggle/Plus 装飾、新タイポ、`primary` 色の見出し、shadow-glass ボタン）。App.test.tsx の `getByText('ページが見つかりません')` を温存するため見出しは 1 ノードに統合
- [X] T049 [P] `frontend/src/App.tsx` は既に `bg-background text-textPrimary` で新トークン参照済み（変更不要）
- [X] T050 サブエージェントで両 workspace の vitest を実行。frontend 143 / backend 108 = 251 全 PASS を確認
- [X] T051 サブエージェントで `yarn lint` を実行、警告 0 件を確認
- [ ] T052 サブエージェントで `yarn workspace @kodawari-hub/frontend e2e` を実行し、`browse.spec.ts` / `auth.spec.ts` / `my-kodawari.spec.ts` / `a11y.spec.ts` がすべてグリーンであることを確認（**手動実行: Wrangler + Vite の同時起動が必要、本セッションでは未実行**）
- [ ] T053 `yarn workspace @kodawari-hub/frontend build && yarn workspace @kodawari-hub/frontend preview` で本番ビルドプレビューを起動し、SC-001〜SC-006 の達成状況を以下のとおり段階的に検証する（[quickstart.md §5](./quickstart.md) 参照）
- [X] T053a [P] **WCAG AA 自動アサート（FR-018 / SC-004）**: `@axe-core/playwright` を `frontend/` に dev-dep として追加完了、`frontend/e2e/a11y.spec.ts` を新規作成して `/`（未ログイン）と `/me`（ログイン後）の 2 ページで `new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()` → `violations.length === 0` をアサート。実行は T052 と同じく手動 Playwright 起動が必要
- [ ] T053b [P] **Lighthouse Accessibility スコア（SC-004 補強）**: ビルドプレビュー (`http://127.0.0.1:4173`) に対して `npx lighthouse --only-categories=accessibility --output=json --output-path=./.tmp/lighthouse.json --chrome-flags="--headless"` を実行。Accessibility カテゴリスコア **≥ 95** を確認。結果ファイルは `.gitignore` 配下の `.tmp/` に保存（**手動実行**）
- [X] T053c [P] **コントラスト実測の証跡（FR-018 補強）**: 主要 4 組合せ（background × textPrimary 14.6:1、background × textSecondary 5.2:1、primary × textOnDark 6.8:1、atelier 黒系 × textOnDark 15.6:1）の実測値を `specs/004-design-brushup/research.md` の R13 として追記。すべて 4.5:1 を上回り AA 基準達成
- [ ] T053d [P] **視覚チェック（SC-001 / SC-002 / SC-006）**: [quickstart.md §3](./quickstart.md) のチェックリストを上から順に目視確認（**手動実行**）
- [X] T054 `README.md` の Scope セクションを 003 → 004 へ更新し、「デザイン」セクションを新設して Memphis × Liquid Glass / atelier カード / ページネーション / WCAG AA を簡潔に紹介。仕様リンクも 004 を先頭へ

---

## Phase 7.5: Brushup Round 2 (目視確認フィードバック反映)

**Purpose**: 2026-05-14 のユーザー目視確認で指摘された 2 点（Memphis モチーフがヒーロー以降で途切れて見える / 「もっと見る」が画面外に流れる SPA 想定崩れ）を解消する。Clarifications Session 2026-05-14 で確定した方針：
- カード更新は append → **replace** へ変更（1 ページ常に 12 件）
- 末尾到達後は先頭ページへ **ループ**（ボタンは消えない）
- 件数インジケータ `a–b 件 / 全 c 件` を新設
- 「もっと見る」と件数インジケータを sticky フッタへ昇格させ、画面下端に常設（FR-008e）
- `AtelierBackground` を `HeroSection` 内から `TopPage` 直下 `<main>` の絶対背景レイヤへ昇格させ、グリッド領域も装飾でカバー（FR-003a）

- [X] T055 [P] Vitest（Red）: `frontend/src/presentation/hooks/__test__/use-kodawari-list.test.ts` を新規作成し、(a) 初期 loadInitial 後に `items.length === pageSize`、`currentOffset === 0`、`total` が API 値、(b) loadMore で API は `offset=12` で呼ばれ、戻り値で **既存 items を差し替え**（concat ではない）、`currentOffset === 12`、(c) loadMore を末尾で押下すると次の API 呼出は `offset=0` で **ループ**、(d) `pageStart / pageEnd` が `currentOffset+1` / `min(currentOffset+items.length, total)` を返す、を検証
- [X] T056 [GREEN] `frontend/src/presentation/hooks/use-kodawari-list.ts` を replace + loop モデルへ書き換え（`currentOffset` state を追加、`loadMore` で `nextOffset = current+limit; if (nextOffset >= total) nextOffset = 0;`、戻り値で `items` を置換、`pageStart` / `pageEnd` を公開）して T055 をパス
- [X] T057 [P] Vitest（Red）: `frontend/src/presentation/components/__test__/PaginationStatus.test.tsx` を新規作成し、(a) `total === 0` または `total <= pageSize` で何も描画しない、(b) `pageStart=13 / pageEnd=24 / total=50` で `13–24件 / 全50件` を含むテキストを描画、(c) ライブリージョン (`aria-live="polite"`) としてアナウンスされる、を検証
- [X] T058 [GREEN] `frontend/src/presentation/components/PaginationStatus.tsx` を新規実装して T057 をパス
- [X] T059 Vitest（Red）: `frontend/src/presentation/components/__test__/LoadMoreButton.test.tsx` を書き直し、`hasMore` prop を廃止して常時表示モデルに合わせる（loading / error / 正常 3 状態のみ。`hasMore=false` で空表示するテストは削除）
- [X] T060 [GREEN] `frontend/src/presentation/components/LoadMoreButton.tsx` から `hasMore` を除去、常時表示モデルに改修。親側で `total <= pageSize` のとき非表示にできるよう、必要なら `visible` のような Props は導入せず単純に親で条件レンダリングする
- [X] T061 `frontend/src/presentation/pages/TopPage.tsx` を sticky フッタレイアウトに改修。`<main className="relative isolate min-h-screen overflow-hidden">` 直下に `<AtelierBackground density="medium" />` を絶対配置し、最下部に `<footer className="sticky bottom-0 ...">` で `PaginationStatus` + `LoadMoreButton` を配置（`total > pageSize` のときのみ表示）。`useKodawariList` から `pageStart / pageEnd / total` も受け取り PaginationStatus へ渡す
- [X] T062 `frontend/src/presentation/components/HeroSection.tsx` から `<AtelierBackground />` を削除（責務を `TopPage` に移譲、二重描画を避ける）。Hero 自体の `relative isolate overflow-hidden` も外す（main が isolate を持つため）
- [X] T063 `frontend/src/presentation/components/AtelierBackground.tsx` のモチーフ配置を main 全高に対応させる（既存の Hero 前提座標 `top-[N]px` の一部を `inset` / `bottom` を使った相対座標へ調整、グリッド領域に重なる下半分にも 2〜3 個のアクセントモチーフを追加）。`density` props の挙動は維持
- [X] T064 `frontend/src/presentation/pages/__test__/TopPage.test.tsx` を replace+loop モデルに合わせて更新（追加データは差し替わる、件数インジケータが表示される、5xx の再読込が機能する）。EmptyState ケースは維持
- [X] T065 `frontend/e2e/browse.spec.ts` の「もっと見る」テストを書き直す: (a) 初期 12 件描画、(b) 「もっと見る」押下後 **再び 12 件**（差し替え。append でないことを cards.count() == 12 で検証）、(c) 件数インジケータ `a–b 件 / 全 c 件` の表示が更新される、(d) 末尾を超えて押下するとループして件数インジケータが 1 始まりに戻る、(e) 総件数 ≤ 12 のときボタンと件数インジケータが非表示
- [X] T066 サブエージェントで `yarn workspace @kodawari-hub/frontend test` を実行し、Vitest 全 PASS を確認（T055/T057/T059/T064 の Green 確認込み）
- [X] T067 サブエージェントで `yarn workspace @kodawari-hub/frontend e2e` を実行し、`browse.spec.ts` / `auth.spec.ts` / `my-kodawari.spec.ts` / `a11y.spec.ts` 全グリーンを確認

**Checkpoint**: 「もっと見る」の差し替え動作 + 件数インジケータ + sticky フッタ + main 全体を覆うモチーフ装飾が完成し、目視で「Memphis 装飾がグリッド領域まで続いている」かつ「もっと見るが常に画面下にある」状態であること。

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 依存なし。最初に実施
- **Foundational (Phase 2)**: Setup 完了後。US1〜US4 すべての前提
- **User Stories (Phase 3–6)**: Foundational 完了後に着手可能。US1 / US2 / US3 / US4 は基本的に独立（ただし US1 と US2 は同じトップページなので最終結合時に必ず両方適用すべき）
- **Polish (Phase 7)**: 全ストーリー完了後

### User Story Dependencies

- **US1（P1, ヒーロー）**: Foundational 完了後すぐ着手可
- **US2（P1, カードグリッド + ページネーション）**: Foundational 完了後すぐ着手可。`KodawariColumns` 削除は US2 のスコープ内
- **US3（P2, /me）**: Foundational 完了後すぐ着手可。US1/US2 と独立
- **US4（P3, TopBar）**: Foundational 完了後すぐ着手可。US1/US2/US3 と独立

### Within Each User Story

- テスト Red → 実装 Green → リファクタの順を守る（Constitution II）
- 同一ファイルを更新する 2 タスクは並列実行不可
- US2 はバックエンド層（T019–T023）が先、フロント層（T028–T035）が後（API 契約を確定してから FE が呼ぶ）

### Parallel Opportunities

- T001 / T002 は完全並列
- T004/T006 のテスト書き起こしは並列
- T008/T009/T010 の US1 テスト書き起こしは並列
- T017/T018 の US2 バックエンドテスト書き起こしは並列
- T024〜T027 の US2 フロントテスト書き起こしは並列
- T037〜T039 の US3 テスト書き起こしは並列
- 開発者が複数いれば、Phase 2 完了後に US1 / US2 / US3 / US4 を 4 並列で進行可

---

## Parallel Example: User Story 2 のテスト先行ブロック

```bash
# Backend テストを並列起動（別ファイル）
Task: "T017 Vitest Red: backend/src/usecase/__test__/list-kodawari.test.ts 拡張"
Task: "T018 Vitest Red: backend/src/presentation/__test__/kodawari-route.test.ts 拡張"

# Frontend テストを並列起動（別ファイル）
Task: "T024 Vitest Red: frontend/src/usecase/__test__/list-kodawari.test.ts 拡張"
Task: "T025 Vitest Red: frontend/src/presentation/components/__test__/KodawariCard.test.tsx 改修"
Task: "T026 Vitest Red: frontend/src/presentation/components/__test__/LoadMoreButton.test.tsx 新規"
Task: "T027 Vitest Red: frontend/src/presentation/components/__test__/KodawariGrid.test.tsx 新規"
```

---

## Implementation Strategy

### MVP First (US1 + US2 で公開トップが完成)

1. Phase 1（Setup）+ Phase 2（Foundational）を完了し基盤を整える
2. Phase 3（US1, ヒーロー）を完了して新ビジュアルのファーストインプレッションを獲得
3. Phase 4（US2, カードグリッド + ページネーション）を完了してトップページ全体を新世界観に統一
4. **STOP and VALIDATE**: `yarn dev` で目視 + Playwright E2E `browse.spec.ts` 緑を確認
5. 必要ならこの時点で本番デプロイし、`/me` と `TopBar` の刷新を後追いリリース

### Incremental Delivery

1. Setup + Foundational → 基盤完成
2. US1 → ヒーロー刷新（カード部分は旧見た目が残る一時状態でも OK）→ Deploy / Demo
3. US2 → カード + ページネーション刷新 → Deploy / Demo（MVP 完成）
4. US3 → `/me` 刷新 → Deploy / Demo
5. US4 → TopBar 刷新 → Deploy / Demo
6. Phase 7（Polish）→ Final Deploy

### Parallel Team Strategy

メンバー複数の場合：

1. 全員で Setup + Foundational を完了
2. 並列に着手：
   - Dev A: US1（ヒーロー）
   - Dev B: US2 backend → US2 frontend（同一人物が一気通貫した方が API 契約のブレを抑えやすい）
   - Dev C: US3（`/me`）
   - Dev D: US4（TopBar）
3. それぞれ独立してマージ可能。最後に Polish を全員で

---

## Notes

- [P] タスク = 別ファイル / 先行依存なし
- [Story] ラベル = US1〜US4 のいずれかに紐付くフェーズタスクのみ付与（Setup / Foundational / Polish には付けない）
- Red→Green→Refactor の TDD サイクルは Constitution II により非可逆。テストを後追いで書く・スキップする運用は禁止
- 各タスクは原則 1 コミット相当の粒度。複数タスクをまとめてコミットする場合は smart-commit でメッセージを統合してよい
- Checkpoint で必ず動作確認し、回帰がないことを目視 + テストで担保してから次フェーズへ進む
