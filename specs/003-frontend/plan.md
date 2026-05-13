# Implementation Plan: フロントエンド (こだわり登録 + 公開閲覧 UI)

**Branch**: `003-frontend` | **Date**: 2026-05-13 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/003-frontend/spec.md`

## Summary

ユーザーが「自分のこだわり」を登録・編集・削除し、全ユーザーの「こだわり」をカードでランダム閲覧できる React SPA を、`specs/002-backend-api/` の API を消費する形で実装する。技術アプローチは **React 19 + Vite 5 + Tailwind CSS v3 + Playwright** をベースに、Constitution I (Clean Architecture) をフロントにも適用 (`domain` / `usecase` / `infrastructure` / `presentation` の 4 層を `frontend/src/` 配下に再現) し、Constitution II (Test-First) を Vitest による Domain / Use Case の Red→Green サイクルで担保する。E2E は Playwright (CI 自動化) + Playwright MCP (対話的デバッグ) で US1〜US3 を網羅する。Clarifications セッション (2026-05-13) で確定した 4 件 — (Q1) 未認証ユーザーのニックネーム入力はトップ画面 `/` のヒーロー領域インライン、(Q2) カード裏返しは `<button>` のネイティブ Enter / Space、(Q3) フィードバックはページ上部固定インラインバナー、(Q4) `prefers-reduced-motion` 時はスクロール停止 + 裏返しは瞬時切替 — を全工程に組み込む。

## Technical Context

- **Language/Version**: TypeScript 5.5+ (`tsconfig.base.json` 継承)、Node 20 LTS (`.nvmrc`)
- **Primary Dependencies**:
  - 既存: React 19.2 / ReactDOM 19.2、Vite 5.4、@vitejs/plugin-react 4.x、Vitest 2.1、@testing-library/react 16、@testing-library/jest-dom 6、jsdom 25
  - 追加: Tailwind CSS 3.x + autoprefixer + postcss、@playwright/test (frontend workspace devDeps)、eslint-plugin-react + eslint-plugin-react-hooks (root devDeps)
- **Storage**: フロントは無し (永続化は backend / D1)。ブラウザストレージへの書込みもしない (Cookie は HttpOnly)
- **Testing**:
  - 単体 / コンポーネント: Vitest + RTL (`frontend/src/**/*.test.{ts,tsx}`)
  - E2E: Playwright (`frontend/e2e/*.spec.ts`)、Playwright MCP は対話デバッグ用
- **Target Platform**:
  - 配信: Cloudflare Pages (ローカル開発は Vite 5173 → Vite proxy → Wrangler dev 8787)
  - 対応ブラウザ: モダンブラウザ最新 2 メジャー (Chromium / Firefox / Safari / Edge)。`Intl.Segmenter` 要件で Safari 14.1+
- **Project Type**: web (frontend + backend のモノレポ、本フェーズは frontend workspace のみ拡張)
- **Performance Goals**:
  - 初回描画 (LCP) < 2.0s @ broadband
  - カード裏返し / 自動スクロール 60 fps (CSS animation で GPU 合成)
- **Constraints**:
  - 同一オリジン前提 (CORS 不要)、`Cache-Control: no-store` を尊重
  - HttpOnly Cookie のため JS から Cookie を直接読まない
  - フロントは backend の挙動を変更しない (003 スコープ外)
  - `prefers-reduced-motion: reduce` 検知時はアニメーションを無効化 (Clarifications Q4)
- **Scale/Scope**: 3 画面 (TopPage `/`、MePage `/me`、NotFoundPage 簡易フォールバック) + 共通ヘッダ。1 ページ最大 50 カード表示

## Constitution Check

> 各原則を 003-frontend のスコープで照合する。違反 → 即修正、または `Complexity Tracking` に正当化を記載。

### I. Clean Architecture — ✅ PASS

- `frontend/src/{domain,usecase,infrastructure,presentation}` を新設し、依存方向は外側 → 内側。
- Domain は React にも Vite にも依存しない。`Intl.Segmenter` のみ使用 (標準 Web API、Domain 利用 OK)。
- Use Case は `Deps = { api: ApiClient }` を受ける純関数。`fetch` を直接触らないことで Vitest からモック可能。
- Infrastructure に `ApiClient` を置く。
- Presentation (React) のみが Hooks / DOM API を使う。
- Backend と **同名・同シグネチャ** で Domain を実装。

### II. Test-First Development (NON-NEGOTIABLE) — ✅ PASS

- Domain 3 件 (`graphemeLength` / `Nickname` / `KodawariText`) は backend と同形式で Red → Green コミット。
- Use Case 6 件 (`registerUser` / `getMe` / `getMyKodawari` / `upsertMyKodawari` / `deleteMyKodawari` / `listKodawari`) も Red → Green。
- Presentation 層のコンポーネントテスト (`AuthProvider`, `NicknameForm`, `MyKodawariForm`, `KodawariCard`, `MessageBanner` 等) も Test-First。
- E2E は単体テストの後段。Spec US4 として必須。
- `it.skip` / `test.todo` の常用は禁止。

### III. Harness Engineering via ESLint & Vitest — ✅ PASS

- root ESLint config を継承。`eslint-plugin-react` v7 + `eslint-plugin-react-hooks` v5 を frontend ブロックに追加。
- Vitest は既存設定をそのまま使用 (`jsdom`, `globals: true`)。
- CI (`.github/workflows/ci.yml`) は lint → test → e2e を直列実行する形に拡張。Playwright のブラウザバイナリは GitHub Actions の cache (`~/.cache/ms-playwright`) を使う。
- 失敗報告は CLAUDE.md 形式 (`ERROR / WHY / FIX / EXAMPLE`)。サブエージェント経由で実行する運用は既存通り。

### IV. YAGNI — ✅ PASS

- React Router、Redux / Zustand、react-hook-form、framer-motion は **入れない**。
- 状態管理は React の組込み機能のみ。フォームバリデーションは Domain の純関数。
- Clarifications Q1/Q2/Q3 で UI 配置がシンプル化された (モーダル / 専用ルート / トーストは不要)。
- 「将来必要かも」を理由とした拡張は導入しない。

### V. Cloudflare-Aligned Stack Selection — ✅ PASS

- ホスティング: Cloudflare Pages。`frontend/public/_redirects` で SPA fallback。
- API は同一オリジンで `/api/*` を Workers に向ける。CORS なし。
- Cookie: backend が既に `HttpOnly / Secure / SameSite=Strict / Max-Age=1y` で発行済み。
- Vite proxy で `/api → 127.0.0.1:8787` を行うことで、ローカルでも本番と同じ「同一オリジン感」。
- バンドルサイズ目標: 初期表示 JS を gzipped で 100KB 以内。

### Constitution Check 結論

5 原則すべて PASS。`Complexity Tracking` は空のまま。

## Project Structure

### Documentation (this feature)

```text
specs/003-frontend/
├── plan.md                              # 本ファイル
├── research.md                          # Phase 0
├── data-model.md                        # Phase 1
├── quickstart.md                        # Phase 1
├── contracts/
│   └── frontend-api-consumption.md      # Phase 1 (FE→BE 消費契約)
├── checklists/
│   └── requirements.md                  # /speckit.specify
└── tasks.md                             # /speckit.tasks で生成予定
```

### Source Code (repository root)

本フェーズで新規 / 変更するのは frontend workspace + ルートの共通設定のみ。Backend には触らない。

```text
frontend/
├── index.html
├── package.json                         # tailwindcss / postcss / autoprefixer / @playwright/test を追加、e2e スクリプト追加
├── postcss.config.js                    # 新規
├── tailwind.config.ts                   # 新規 (idea/design.md のパレット定義)
├── tsconfig.json                        # 必要に応じて types 追加
├── vite.config.ts                       # 既存 (proxy 設定済み)
├── vitest.config.ts                     # 既存
├── playwright.config.ts                 # 新規
├── public/
│   └── _redirects                       # 新規 (SPA fallback)
├── src/
│   ├── main.tsx                         # 既存、index.css の import を追加
│   ├── index.css                        # 新規 (@tailwind base/components/utilities)
│   ├── App.tsx                          # 全面書き換え。Router + AuthProvider + ページ切替
│   ├── test-setup.ts                    # 既存
│   ├── domain/                          # 新規
│   │   ├── grapheme.ts
│   │   ├── nickname.ts
│   │   ├── kodawari-text.ts
│   │   ├── user.ts
│   │   ├── kodawari.ts
│   │   ├── result.ts
│   │   ├── api-error.ts
│   │   └── __test__/
│   │       ├── grapheme.test.ts
│   │       ├── nickname.test.ts
│   │       └── kodawari-text.test.ts
│   ├── usecase/                         # 新規
│   │   ├── register-user.ts
│   │   ├── get-me.ts
│   │   ├── get-my-kodawari.ts
│   │   ├── upsert-my-kodawari.ts
│   │   ├── delete-my-kodawari.ts
│   │   ├── list-kodawari.ts
│   │   └── __test__/                    # 各 Use Case の Red→Green テスト
│   ├── infrastructure/
│   │   ├── api-client.ts
│   │   └── __test__/api-client.test.ts
│   └── presentation/
│       ├── router/
│       │   ├── router.ts                # pathname + popstate の最小ルータ
│       │   └── __test__/router.test.ts
│       ├── hooks/
│       │   ├── auth-context.tsx         # AuthContext + Provider + useAuth + MessageBanner state
│       │   └── __test__/auth-context.test.tsx
│       ├── components/
│       │   ├── NicknameForm.tsx         # TopPage Hero 内 (未認証時)
│       │   ├── WelcomeBox.tsx           # TopPage Hero 内 (認証済み時)
│       │   ├── MyKodawariForm.tsx
│       │   ├── KodawariCard.tsx         # <button aria-pressed> ベース (Clarifications Q2)
│       │   ├── KodawariColumns.tsx      # 自動スクロール複数列 (prefers-reduced-motion 対応)
│       │   ├── MessageBanner.tsx        # ページ上部固定バナー (Clarifications Q3)
│       │   ├── LoadingIndicator.tsx
│       │   ├── EmptyState.tsx
│       │   ├── TopBar.tsx
│       │   └── __test__/
│       └── pages/
│           ├── TopPage.tsx
│           ├── MePage.tsx
│           ├── NotFoundPage.tsx         # 簡易フォールバック
│           └── __test__/
└── e2e/                                 # 新規 (Playwright)
    ├── auth.spec.ts                     # US1 + 401 / 5xx 経路
    ├── my-kodawari.spec.ts              # US2 (upsert / update / delete)
    ├── browse.spec.ts                   # US3 (random + flip / reduced-motion)
    ├── support/
    │   ├── reset-db.ts                  # globalSetup から呼ぶ D1 リセット
    │   └── fixtures.ts                  # 認証済みコンテキスト用 fixture
    └── tsconfig.json                    # Playwright 用最小 tsconfig (任意)

# ルート (変更が必要なもの)
.github/workflows/ci.yml                 # E2E ジョブを追加 (Playwright cache 含む)
eslint.config.js                         # eslint-plugin-react / react-hooks を frontend ブロックに追加
package.json                             # devDeps に eslint-plugin-react、react-hooks を追加 + 'e2e' スクリプト
README.md                                # フロント開発 / E2E 実行手順への参照
CLAUDE.md                                # Active Spec Kit Plan セクションを 003-frontend に更新
```

**Structure Decision**: 上記の通り `frontend/src/{domain,usecase,infrastructure,presentation}` を新設し、backend の 4 層構成と対称な配置にする。E2E は `frontend/e2e/` に独立配置し、Vitest の `include` パターン (`src/**/*.test.{ts,tsx}`) と衝突しないよう **拡張子と配置で分離** する (Vitest は `e2e/` を読まない、Playwright は `src/` を読まない)。

## Complexity Tracking

> Constitution Check で違反がある場合のみ記載する。

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| (none) | — | — |

---

## Post-Phase-1 Constitution Re-check

設計 (data-model / contracts / Clarifications 反映) を踏まえた再確認:

- **I.** Domain 層が backend と同じシグネチャを持ち、`Intl.Segmenter` 以外の外部依存を持たない設計を data-model で固定。Use Case は `Deps` 経由で `ApiClient` を受け取り、`fetch` から完全に分離されている。✅
- **II.** Domain / Use Case ごとにテストファイル (`__test__/`) が予約されており、Red→Green サイクル前提のディレクトリ配置。Component テストも同じ規約。✅
- **III.** ESLint config の拡張、CI への E2E ジョブ追加が plan で明記。Playwright cache 戦略も決定。✅
- **IV.** 追加ライブラリは Tailwind と Playwright のみ。状態管理 / ルーティング / フォーム / アニメーションは外部依存なし。Clarifications によりさらに UI の枝分かれが減った。✅
- **V.** 同一オリジン構成と HttpOnly Cookie を尊重する設計、Cloudflare Pages 配信と SPA fallback も明記。✅

→ 5 原則 PASS、`Complexity Tracking` は空。`/speckit-tasks` へ進行可能。
