![alt text](image.png)---

description: "Task list for 001-scaffold-monorepo"
---

# Tasks: モノレポ環境構築と最低限の動作確認

**Input**: Design documents from `/specs/001-scaffold-monorepo/`
**Prerequisites**: plan.md, spec.md, research.md, contracts/api-health.md, quickstart.md
**Tests**: 必須（Constitution II `Test-First` が NON-NEGOTIABLE であるため、テストは省略不可）

**Organization**: タスクは User Story 単位にグループ化。Phase 1〜2 を完了後、各 Phase（US1〜US3）は
できる限り独立にテスト可能。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 異なるファイル・先行依存なしで並列実行可
- **[Story]**: US1 / US2 / US3 のいずれかに属するタスクのみ付与
- パス・ファイル名は plan.md `Project Structure` に従う

## Path Conventions

- Frontend workspace: `frontend/`（`@kodawari-hub/frontend`）
- Backend workspace: `backend/`（`@kodawari-hub/backend`）
- ルート: `package.json` / `eslint.config.js` / `vitest.workspace.ts` / `tsconfig.base.json` 等

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: monorepo の骨格を立て、依存解決とツールチェーン固定を行う

- [X] T001 ルート `package.json` を作成（`"private": true`, `"workspaces": ["frontend", "backend"]`, `"packageManager": "yarn@4.x.x"`、最小スクリプト: `lint`, `test`, および各 workspace の dev コマンドを呼ぶエイリアス `dev:frontend` = `yarn workspace @kodawari-hub/frontend dev`, `dev:backend` = `yarn workspace @kodawari-hub/backend dev`）
- [X] T002 `.nvmrc` に Node 20 LTS を記載（例: `20.18.0`）
- [X] T003 [P] `.yarnrc.yml` に `nodeLinker: node-modules` を設定
- [X] T004 [P] ルート `tsconfig.base.json` を作成（`strict: true`, `target: ES2022`, `module: ESNext`, `moduleResolution: Bundler`, `noUncheckedIndexedAccess: true` を含める）
- [X] T005 [P] ルート `.gitignore` を作成（`node_modules/`, `.yarn/cache`, `.yarn/install-state.gz`, `dist/`, `.wrangler/`, `*.log`, `.DS_Store` を含める）
- [X] T006 ルートで `corepack enable && yarn install` を実行し、`yarn.lock` を生成・コミット候補にする

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Lint / Test ハーネスと両 workspace の最小骨格を準備（全 User Story の前提）

**⚠️ CRITICAL**: 本 Phase 完了まで Phase 3 以降の User Story タスクは開始してはならない

- [X] T007 [P] ルート `eslint.config.js` を作成（flat config、`frontend/**` と `backend/**` を対象、Frontend 用 React override・Backend 用 `no-restricted-globals` override を含む）
- [X] T008 [P] ルート `vitest.workspace.ts` を作成（`frontend/vitest.config.ts` と `backend/vitest.config.ts` の 2 プロジェクトを集約）
- [X] T009 Frontend workspace を初期化: `frontend/package.json`（`name: "@kodawari-hub/frontend"`, deps: react/react-dom/vite/@vitejs/plugin-react/typescript/vitest/jsdom/@testing-library/react, scripts: `dev`, `build`, `lint`, `test`）, `frontend/tsconfig.json`（base 継承）, `frontend/index.html`, `frontend/src/main.tsx`（仮 `<App />` レンダ）, `frontend/src/App.tsx`（プレースホルダ）
- [X] T010 Backend workspace を初期化: `backend/package.json`（`name: "@kodawari-hub/backend"`, deps: hono/wrangler/typescript/vitest, scripts: `dev` (= `wrangler dev`), `lint`, `test`）, `backend/tsconfig.json`（base 継承）, `backend/wrangler.toml`（`name`, `main = "src/index.ts"`, 当日付の `compatibility_date`）, `backend/src/index.ts`（最小 Hono アプリの export のみ、ヘルスルートは未登録）
- [X] T011 [P] Backend の 4 層ディレクトリと各層配下の `__test__/` を作成し `.gitkeep` を置く（FR-007）: `backend/src/domain/.gitkeep`, `backend/src/domain/__test__/.gitkeep`, `backend/src/usecase/.gitkeep`, `backend/src/usecase/__test__/.gitkeep`, `backend/src/infrastructure/.gitkeep`, `backend/src/infrastructure/__test__/.gitkeep`, `backend/src/presentation/.gitkeep`, `backend/src/presentation/__test__/.gitkeep`。`usecase/__test__/.gitkeep` は T015 で実テストを置いた際に削除可。
- [X] T012 [P] `backend/vitest.config.ts` を作成（`environment: 'node'`, include: `src/**/__test__/**/*.test.ts`）
- [X] T013 `frontend/vite.config.ts` を作成（`@vitejs/plugin-react` 有効化、`server.proxy['/api'] = { target: 'http://127.0.0.1:8787', changeOrigin: true }`）
- [X] T014 [P] `frontend/vitest.config.ts` を作成（`environment: 'jsdom'`, include: `src/**/*.test.{ts,tsx}`, setupFiles で `@testing-library/jest-dom` を読み込む `frontend/src/test-setup.ts` を併設）

**Checkpoint**: ここまでで `yarn lint` と `yarn test` を実行できる状態になる（ただしテストは未追加のため
Vitest は 0 件で成功扱い／失敗扱いになる挙動を確認しておくこと）

---

## Phase 3: User Story 1 - ローカルでフロントエンドとバックエンドが起動して相互通信できる (Priority: P1) 🎯 MVP

**Goal**: クローン環境で 2 ターミナル起動だけで、ブラウザ `http://localhost:5173` に
バックエンドのヘルスチェック応答 (`status: ok`) が描画される

**Independent Test**: quickstart.md の Setup〜Run 手順を新規 worktree 等で実行し、ブラウザ画面に
`status: ok` と ISO 形式の `checkedAt` が表示されることを確認

### Tests for User Story 1 (Constitution II により MUST) ⚠️

> Red→Green を履歴上明示するため、テストは実装より先に「失敗する状態でコミット」すること

- [X] T015 [US1] `backend/src/usecase/__test__/health.test.ts` を作成（test1: `getHealthStatus().status === 'ok'`, test2: `new Date(getHealthStatus().checkedAt).toISOString() === getHealthStatus().checkedAt` 相当の ISO 8601 妥当性）。この時点で `health.ts` は未作成のためテストは Red。Red 状態で 1 コミット。

### Implementation for User Story 1

- [X] T016 [US1] `backend/src/usecase/health.ts` を実装し `getHealthStatus(): { status: 'ok'; checkedAt: string }` を export。T015 を Green にする 1 コミット。
- [X] T017 [US1] `backend/src/presentation/health-route.ts` を実装（Hono の `app.get('/api/health', c => c.json(getHealthStatus(), 200, { 'Cache-Control': 'no-store' }))`）
- [X] T018 [US1] `backend/src/index.ts` を更新し `health-route` を `/api` ベースにマウントして Hono app を default export（Workers エントリ）
- [X] T019 [US1] `frontend/src/App.tsx` を更新し、初期表示で `fetch('/api/health')` → 取得した `status` と `checkedAt` を画面に描画（loading / error の最低限の状態分岐を含む）
- [X] T020 [P] [US1] `frontend/src/App.test.tsx` を作成（`global.fetch` を `vi.fn()` でモックし、初期描画時に loading 表現が出ること・mock 解決後に `status: ok` が描画されることを検証）
- [X] T021 [US1] 2 ターミナルで `yarn workspace @kodawari-hub/backend dev` と `yarn workspace @kodawari-hub/frontend dev` を起動し、ブラウザで `http://localhost:5173` を開いて `status: ok` 表示を目視確認（quickstart.md SC-001）

**Checkpoint**: User Story 1 が単独で機能する状態。MVP 達成。

---

## Phase 4: User Story 2 - Lint と単体テストがコマンド一発でグリーンになる (Priority: P1)

**Goal**: ルート 1 コマンド (`yarn lint` / `yarn test`) で両 workspace の検査が exit 0 で終わり、
故意に壊した時は非ゼロ終了する

**Independent Test**: スキャフォールド完了直後の状態で `yarn lint` および `yarn test` を実行して
exit code 0、その後 dummy 失敗を仕込んで exit code 非 0、revert で再び 0 になることを確認

### Tests for User Story 2 (Constitution II の整合確認、追加テストは不要) ⚠️

Frontend / Backend それぞれの最低 1 件テストは T015 と T020 で既に満たされる。本 Phase では
そのテスト群がルートからの 1 コマンドで全件実行されることをハーネス検証する。

### Implementation for User Story 2

- [X] T022 [US2] ルート `package.json` の `scripts.lint` を確定（`"eslint . --max-warnings=0"`）
- [X] T023 [US2] ルート `package.json` の `scripts.test` を確定（`"vitest run"`、`vitest.workspace.ts` を自動検出）
- [X] T024 [US2] ルートで `yarn lint` を実行し exit 0 を確認。違反があれば該当 workspace の TS / ESLint 設定を調整して 0 件に揃える
- [X] T025 [US2] ルートで `yarn test` を実行し、Frontend / Backend 双方のテストが PASS、合計 2 件以上であることを確認
- [X] T026 [US2] 故障注入検証: 一時的に `backend/src/usecase/health.ts` の戻り値を改変、または Frontend に未使用変数を追加して `yarn test` / `yarn lint` が非ゼロで終了することを確認したのち revert（コミットしない）

**Checkpoint**: ハーネスが Red を Red と判定できる状態が確認できた。Constitution III 達成。

---

## Phase 5: User Story 3 - CI が push / PR に対して Lint・テストを実行する (Priority: P2)

**Goal**: GitHub に push および PR を作成すると、CI で同じ `yarn lint` / `yarn test` が走り、
失敗時はマージ可否に反映される

**Independent Test**: feature ブランチを push し GitHub Actions の `ci` ワークフローが緑になることを確認。
次に dummy 失敗をコミットして同ワークフローが赤になることを確認

### Implementation for User Story 3

- [X] T027 [US3] `.github/workflows/ci.yml` を作成: `on: { push: { branches: [main] }, pull_request: {} }`, jobs.ci.runs-on: `ubuntu-latest`, steps: checkout → `corepack enable` → setup-node@v4 with `node-version-file: .nvmrc` and `cache: yarn` → `yarn install --immutable` → `yarn lint` → `yarn test`
- [X] T028 [US3] feature ブランチを GitHub に push し、Actions の `ci` ワークフローが PASS することを Web UI で確認（PR #1、run 25738033683、29s で全ステップ緑）
- [X] T029 [US3] dummy 失敗（テスト or lint）をコミットして push し、CI が非ゼロ終了して Checks に赤が反映されることを確認、その後 revert（run 25738148233 failure → revert 0e2fd74 → run 25738206735 success）
- [X] T030 [US3] `README.md` の Verify 節に「`main` ブランチで Settings → Branches → Branch protection rule を追加し、`ci` を Required status check に設定すること」を明記（実設定は手作業、本タスクではドキュメント化のみ）
- [X] T031a [US3] **制約あり完了**: GitHub Free + private プランでは branch protection / rulesets ともに 403 (要 Pro or public)。技術的強制は不可と判明し、代替として CODEOWNERS (`.github/CODEOWNERS`) を設置、リポジトリの auto-merge / squash-merge / delete-branch-on-merge を `gh repo edit` で有効化。運用ルールを README "Branch protection (運用ルール: 弱い保護)" に明文化。Pro 化または public 化の際は本タスクを再オープンして rulesets を仕込む

**Checkpoint**: User Story 3 完了。MVP+ の運用ガードが揃う。

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: README 完成、quickstart 検証、Spec/Plan/Tasks の最終整合

- [X] T031 [P] ルート `README.md` を完成: 前提（Node 20 + Yarn 4 + Corepack）、Setup、Run（2 ターミナル）、Verify（`yarn lint` / `yarn test`）、CI 概要、Troubleshooting を網羅（FR-010）
- [ ] T032 [P] `specs/001-scaffold-monorepo/quickstart.md` を手元で実行し、記載手順だけで SC-001（10 分以内到達）を満たすか検証。乖離があれば quickstart.md か README を修正
- [X] T033 [P] git ログを確認し、`backend/src/usecase/health.{ts,test.ts}` の Red→Green が 2 つのコミットとして残っていることを `git log -p` で確認（Constitution II の手続的根拠）
- [X] T034 final: `corepack enable && yarn install --immutable && yarn lint && yarn test` をルートで一気に走らせ全 PASS を確認

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 先行依存なし。即時開始可
- **Phase 2 (Foundational)**: Phase 1 完了後。全 User Story を block する
- **Phase 3 (US1)**: Phase 2 完了後。MVP 経路
- **Phase 4 (US2)**: Phase 2 完了後。US1 のテスト/実装が完了していると T025 が両 workspace の最低 1 件を満たせるので、実務上は US1 → US2 の順が滑らか
- **Phase 5 (US3)**: Phase 4 までが安定した段階で開始。CI スクリプトが叩く `yarn lint` / `yarn test` がローカルで安定していること
- **Phase 6 (Polish)**: 全 User Story 完了後

### User Story Dependencies

- **US1**: Phase 2 完了で開始可。他 US に依存しない（独立に MVP として完結）
- **US2**: Phase 2 完了で開始可。実務上は US1 のテスト（T015）と Frontend テスト（T020）が完了している方が T025 の「両 workspace に最低 1 件」を素直に満たせる
- **US3**: US2 の安定運用が前提（CI が同じコマンドを叩くため）

### Within Each User Story

- Tests を Red 状態で先にコミット → 実装で Green（Constitution II）
- Use Case → Presentation → Frontend 結線 の順
- 動作確認（quickstart 相当）はユーザーストーリーの最後に行う

### Parallel Opportunities

- **Phase 1**: T003 / T004 / T005 は並列可（T001 後）
- **Phase 2**: T007 / T008 / T011 / T012 / T014 は並列可（T009 / T010 が先に必要）
- **Phase 3**: T020 は T015〜T018 と並列可（Frontend ファイルのみ触る）
- **Phase 6**: T031 / T032 / T033 は並列可

---

## Parallel Example: Phase 2

```text
T007 (eslint.config.js)        ─┐
T008 (vitest.workspace.ts)     ─┤  並列実行可
T011 (backend/src/*/.gitkeep)  ─┤
T012 (backend/vitest.config)   ─┤
T014 (frontend/vitest.config)  ─┘
```

```text
T013 (frontend/vite.config.ts) は T009（frontend init）に依存
T012 (backend/vitest.config.ts) は T010（backend init）に依存
```

---

## Implementation Strategy

### MVP First (User Story 1 のみ)

1. Phase 1 完了
2. Phase 2 完了（ハーネス + 骨格）
3. Phase 3 完了 → ブラウザで `status: ok` 表示確認 → **MVP**

### Incremental Delivery

1. MVP（US1）後、US2 の検証で Lint/Test 体験を整える
2. US3 で CI とブランチ保護を有効化、運用ガードを完成
3. Polish (Phase 6) で README と quickstart を仕上げ、次仕様（例: ユーザー登録機能）へ引き継ぐ

### Solo Developer Strategy（本プロジェクトの想定）

- Phase 1 〜 Phase 2 を 1 イテレーションで完了
- Phase 3 で「テスト先行 → 実装 → 結線 → 目視」を厳密に守る（Constitution II の証拠を履歴に残す）
- Phase 4 〜 Phase 6 はそれぞれ 1 PR で完結させる

---

## Notes

- [P] は「異なるファイル・先行依存なし」での並列性を示すが、Solo Developer 想定では逐次でも構わない
- 各タスクの完了後は `git add` + 個別の小さいコミットを基本とする（特に US1 の Red→Green は 2 コミットで明示）
- Lint / Test はサブエージェント経由で実行し、結果は `ERROR / WHY / FIX / EXAMPLE` 形式で主スレッドへ返す（CLAUDE.md）
- 違反検知用の dummy 改変はコミットしないこと
