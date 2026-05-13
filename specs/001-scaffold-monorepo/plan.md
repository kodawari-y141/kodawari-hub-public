# Implementation Plan: モノレポ環境構築と最低限の動作確認

**Branch**: `001-scaffold-monorepo` | **Date**: 2026-05-12 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-scaffold-monorepo/spec.md`

## Summary

Kodawari Hub の最初の物理スキャフォールドを行う。Yarn workspaces による monorepo を初期化し、
`frontend/` (React + Vite) と `backend/` (Hono + Cloudflare Workers) の 2 workspace を用意する。
Backend には Constitution 原則 I が要求する 4 層 (`domain` / `usecase` / `infrastructure` /
`presentation`) のディレクトリを作り、ヘルスチェック相当の Use Case `getHealthStatus()` を
Vitest (Red→Green) で実装、Hono の `/api/health` から呼び出す。Frontend は初回画面で `/api/health`
を fetch して画面に状態を表示する。`/api` は Vite dev server のリバースプロキシで `wrangler dev`
（既定 `127.0.0.1:8787`）に転送し、本番と同一オリジン挙動をローカルで再現する。ESLint と Vitest を
ルート 1 コマンドで両 workspace 横断実行可能にし、GitHub Actions で push (main) / PR をトリガに
同じコマンドを CI 実行する。

## Technical Context

**Language/Version**: TypeScript 5.x、Node.js 20 LTS（ローカル & CI で固定。`.nvmrc` + `package.json#packageManager`）
**Primary Dependencies**:

- Frontend: React 18+, Vite 5+, Tailwind CSS（v1 では未必須／後続仕様で導入してもよい）
- Backend: Hono 4+, Cloudflare Workers ランタイム (`workerd`), Wrangler 3+
- 共通: TypeScript, ESLint 9 (flat config), Vitest 1+, `@cloudflare/vitest-pool-workers` は本仕様では未使用（Use Case を純関数化したため不要）

**Storage**: 本仕様の範囲外（Cloudflare D1 の導入は後続仕様）
**Testing**: Vitest（フロント/バック共通。各レイヤ直下 `__test__/` に配置）
**Target Platform**:

- 開発: Windows / macOS / Linux（PowerShell・Bash いずれも可）
- 本番: Cloudflare Pages (Frontend) + Cloudflare Workers (Backend)

**Project Type**: Web application（フロント＋バック分離型 monorepo）
**Performance Goals**: ローカルでのヘルスチェック応答 < 1s（SC-005）
**Constraints**:

- Constitution V: Cloudflare Workers 互換でない依存（Node 専用 API、長時間プロセス、巨大バンドル）を Backend に持ち込まない
- Constitution I: Domain / Use Case 層は Workers / Hono / D1 に依存しないこと
- Constitution II: Use Case 層に対する Vitest テストを Red→Green の順で記録すること
- 同一オリジン構成（CORS 設定を持ち込まない。ローカルは Vite proxy で再現）

**Scale/Scope**: 学習目的の MVP スキャフォールド。LOC は数百〜千行未満を想定。

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

本仕様で扱う各原則の遵守状況：

| ID | Principle | この仕様での遵守方針 | Status |
|----|-----------|---------------------|:------:|
| I  | Clean Architecture | Backend に `domain` / `usecase` / `infrastructure` / `presentation` の 4 ディレクトリを作成。本仕様で実体を持つのは `usecase` のヘルスチェック純関数と `presentation` の薄い Hono ルートのみ。`domain` / `infrastructure` は `.gitkeep` または README で骨組みのみ用意。 | PASS |
| II | Test-First (NON-NEGOTIABLE) | `backend/src/usecase/__test__/health.test.ts` を Red 状態で先にコミットし、続くコミットで `usecase/health.ts` を実装して Green とする。Red→Green は 2 コミットで履歴上明示。Frontend には初期ダミーテスト 1 件（`App.test.tsx`）を Vitest で配置。 | PASS |
| III | Harness Engineering | ルート `package.json` に `lint` / `test` スクリプトを定義し `yarn workspaces foreach` または直接ワークスペース指定で全 workspace を実行。GitHub Actions ワークフロー `.github/workflows/ci.yml` で push (`main`) と全 PR をトリガに同コマンドを実行。`main` ブランチ保護は GitHub UI 側で別途設定（手順は README に記載）。 | PASS |
| IV | YAGNI / MVP | スキャフォールド + ヘルスチェック疎通のみを実装。D1、セッション、こだわり API は実装しない。Tailwind / shadcn 等は v1 で導入不要と判断し見送る（後続仕様で導入）。 | PASS |
| V  | Cloudflare-Aligned Stack | Backend は Hono + Wrangler、Frontend は React + Vite で構成。ローカル疎通は Vite proxy で `/api` を `wrangler dev` に転送し、CORS 設定は持ち込まない。本番デプロイ手順は本仕様の範囲外（後続仕様で扱う）。 | PASS |

**Gate result**: 全原則 PASS。`Complexity Tracking` への記載項目なし。

## Project Structure

### Documentation (this feature)

```text
specs/001-scaffold-monorepo/
├── plan.md                # This file
├── research.md            # Phase 0 output
├── data-model.md          # Phase 1 output（本仕様は N/A 宣言のみ）
├── quickstart.md          # Phase 1 output
├── contracts/             # Phase 1 output
│   └── api-health.md      # /api/health の HTTP contract
└── checklists/
    └── requirements.md    # /speckit.specify の品質チェックリスト
```

### Source Code (repository root)

```text
.
├── package.json                        # root: workspaces, scripts (lint/test), packageManager=yarn@4
├── .nvmrc                              # Node 20.x
├── .yarnrc.yml                         # nodeLinker: node-modules（Workers 互換のため）
├── tsconfig.base.json                  # 共通 TS 設定（path/strict）
├── eslint.config.js                    # flat config、両 workspace を対象
├── vitest.workspace.ts                 # 両 workspace の Vitest プロジェクト集約
├── README.md                           # クローン→疎通までの手順
├── .github/
│   └── workflows/
│       └── ci.yml                      # push(main)+PR で lint+test
├── frontend/
│   ├── package.json                    # name: "@kodawari-hub/frontend"
│   ├── vite.config.ts                  # server.proxy['/api'] = 'http://127.0.0.1:8787'
│   ├── tsconfig.json
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx                     # /api/health を fetch し画面表示
│       └── App.test.tsx                # Vitest + @testing-library/react の最小1件
└── backend/
    ├── package.json                    # name: "@kodawari-hub/backend"
    ├── wrangler.toml                   # name, main=src/index.ts, compatibility_date
    ├── tsconfig.json
    └── src/
        ├── index.ts                    # Hono app 起動 + ルート登録
        ├── domain/
        │   └── .gitkeep
        ├── usecase/
        │   ├── health.ts               # getHealthStatus(): { status: 'ok'; checkedAt: string }
        │   └── __test__/
        │       └── health.test.ts      # Red→Green 対象
        ├── infrastructure/
        │   └── .gitkeep
        └── presentation/
            └── health-route.ts         # GET /api/health → usecase 呼び出し
```

**Structure Decision**: `idea/directory.md` と Constitution I に整合する monorepo + 4 層 backend
構成を採用。Frontend 側は本仕様ではクリーンアーキテクチャ層分割を強制せず、`App.tsx` 1 枚で
ヘルス表示のみ行う最小構成とする（後続の UI 機能仕様時にコンポーネント分割方針を別途決める）。

## Complexity Tracking

> 違反なし。Constitution Check は全 PASS。記載項目なし。
