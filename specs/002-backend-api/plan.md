# Implementation Plan: バックエンド API (ユーザー登録 + こだわり管理)

**Branch**: `002-backend-api` | **Date**: 2026-05-12 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/002-backend-api/spec.md`

## Summary

Cloudflare Workers + Hono + D1 上で 6 個の API エンドポイント (`POST /api/users`,
`GET /api/users/me`, `GET /api/kodawari`, `GET /api/kodawari/me`, `PUT /api/kodawari/me`,
`DELETE /api/kodawari/me`) を実装する。Constitution I に従い、Domain 層に値オブジェクト
（`Nickname` / `KodawariText`）と Use Case 入力検証、Use Case 層に各 API のオーケストレーション、
Infrastructure 層に D1 リポジトリ実装、Presentation 層に Hono ルーティングを配置する。
セッションは Cookie ベースで D1 の `users.session_token` カラムに永続化。文字数判定は
`Intl.Segmenter` の grapheme クラスタで行う。Test-First は Domain / Use Case 層に対し
Vitest で適用する。

## Technical Context

**Language/Version**: TypeScript 5.5+、Node 20 LTS（ローカル / CI）、Workers runtime（本番）
**Primary Dependencies**:

- 既存: Hono 4+, Wrangler 3+, `@cloudflare/workers-types`
- 追加: Zod (バリデーション)。Drizzle ORM 等は導入しない (research R1 / R3)

**Storage**: Cloudflare D1 (SQLite)。テーブル: `users`, `kodawari`。マイグレーションは
`backend/migrations/0001_initial.sql` を `wrangler d1 migrations apply` で適用
**Testing**: Vitest。テスト戦略:

- Domain 層: 純関数 / 値オブジェクトの単体テスト
- Use Case 層: リポジトリ interface をテスト用 in-memory fake に差し替えた単体テスト
- Presentation 層: Hono の `app.request()` で in-process HTTP テスト (fake repo を Env に差し込み)
- Infrastructure 層 (D1 実装): 本仕様では unit テスト対象としない (research R7)

**Target Platform**: Cloudflare Workers (本番) / Vite proxy + `wrangler dev --local` (開発)
**Project Type**: Web application (既存 monorepo の `backend/` workspace 内で完結)
**Performance Goals**: SC-002 = `GET /api/kodawari` が永続化 1000 件規模で p95 500ms 以内、ペイロード ≤ 100KB
**Constraints**:

- Constitution I: Domain / Use Case 層は Workers / Hono / D1 に依存しない
- Constitution II: Domain / Use Case 層に対し Vitest テストを Red→Green の順で書く
- Constitution V: Workers 互換 (生 SQL のみ使う方針はバンドルサイズも最小)
- 同一オリジン構成、CORS ヘッダ不出力 (FR-015)

**Scale/Scope**: MVP。利用者は ≲ 数百、こだわりも同程度、`GET /api/kodawari` の母集団 ≲ 1000 件規模

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| ID | Principle | この仕様での遵守方針 | Status |
|----|-----------|---------------------|:------:|
| I | Clean Architecture | Domain (`Nickname`, `KodawariText`, `User`, `Kodawari` の値オブジェクト + リポジトリ interface) / Use Case (各 API ハンドラのオーケストレーション) / Infrastructure (`D1UserRepository`, `D1KodawariRepository`) / Presentation (Hono ルーター) の 4 層を厳守。Domain / Use Case 層は Hono / D1 を import しない。 | PASS |
| II | Test-First (NON-NEGOTIABLE) | 各 Use Case (registerUser, getMe, getMyKodawari, upsertMyKodawari, deleteMyKodawari, listKodawari) と Domain 値オブジェクトに対し、Vitest のテストを Red 状態で先にコミット → 実装で Green。Red→Green は 1 Use Case あたり 2 コミットで明示。 | PASS |
| III | Harness Engineering | 001 で構築済みのルート `yarn lint` / `yarn test` / GitHub Actions CI をそのまま利用。新規追加コードもすべて両者で網羅。 | PASS |
| IV | YAGNI / MVP | 6 エンドポイントと 2 テーブルのみ。ORM / GraphQL / OpenAPI 自動生成 / ロギング基盤 / レート制限はすべて見送り。Zod は入力境界 1 か所のためだけに導入。 | PASS |
| V | Cloudflare-Aligned Stack | Backend は Hono on Workers、データは D1 生 SQL、セッションは Cookie のみ (KV / Durable Objects 等は使わない)。同一オリジン (`/api` 直下) を維持し CORS ヘッダ不出力。 | PASS |

**Gate result**: 全原則 PASS。`Complexity Tracking` への記載項目なし。

## Project Structure

### Documentation (this feature)

```text
specs/002-backend-api/
├── plan.md                 # This file
├── research.md             # Phase 0 output (R1〜R12)
├── data-model.md           # Phase 1 output (User, Kodawari, 制約)
├── quickstart.md           # Phase 1 output (マイグレーション適用 → 6 エンドポイント疎通)
├── contracts/              # Phase 1 output (HTTP contracts)
│   ├── api-users.md        # POST /api/users, GET /api/users/me
│   └── api-kodawari.md     # GET /api/kodawari, GET/PUT/DELETE /api/kodawari/me
└── checklists/
    └── requirements.md     # /speckit.specify の品質チェックリスト
```

### Source Code (existing monorepo, backend/ workspace)

```text
backend/
├── migrations/
│   └── 0001_initial.sql            # users + kodawari テーブル + index
├── wrangler.toml                   # D1 binding を追加 (env.DB)
└── src/
    ├── index.ts                    # Hono app: /api/health (既存) + /api/users + /api/kodawari
    ├── domain/
    │   ├── nickname.ts             # 値オブジェクト: Nickname.parse(input) → Result
    │   ├── kodawari-text.ts        # 値オブジェクト: KodawariText.parse(input) → Result
    │   ├── grapheme.ts             # graphemeLength(s): number (Intl.Segmenter)
    │   ├── user.ts                 # User entity 型 + コンストラクタ
    │   ├── kodawari.ts             # Kodawari entity 型 + コンストラクタ
    │   ├── repositories.ts         # UserRepository / KodawariRepository interface
    │   └── __test__/
    │       ├── nickname.test.ts
    │       ├── kodawari-text.test.ts
    │       └── grapheme.test.ts
    ├── usecase/
    │   ├── health.ts               # (既存)
    │   ├── register-user.ts        # POST /api/users 相当
    │   ├── get-me.ts               # GET /api/users/me 相当
    │   ├── get-my-kodawari.ts      # GET /api/kodawari/me 相当
    │   ├── upsert-my-kodawari.ts   # PUT /api/kodawari/me 相当
    │   ├── delete-my-kodawari.ts   # DELETE /api/kodawari/me 相当
    │   ├── list-kodawari.ts        # GET /api/kodawari 相当
    │   └── __test__/
    │       ├── health.test.ts       # (既存)
    │       ├── register-user.test.ts
    │       ├── get-me.test.ts
    │       ├── get-my-kodawari.test.ts
    │       ├── upsert-my-kodawari.test.ts
    │       ├── delete-my-kodawari.test.ts
    │       └── list-kodawari.test.ts
    ├── infrastructure/
    │   ├── d1-user-repository.ts       # UserRepository の D1 実装
    │   ├── d1-kodawari-repository.ts   # KodawariRepository の D1 実装
    │   ├── id.ts                       # generateUserId / generateKodawariId / generateSessionToken
    │   └── in-memory-repositories.ts   # テスト用 fake (Presentation 統合テスト + Use Case 単体テスト共用)
    └── presentation/
        ├── health-route.ts          # (既存)
        ├── users-route.ts           # POST /api/users + GET /api/users/me
        ├── kodawari-route.ts        # GET /api/kodawari + GET/PUT/DELETE /api/kodawari/me
        ├── session.ts               # getSessionToken / setSessionCookie / clearSessionCookie ヘルパ
        └── __test__/
            ├── users-route.test.ts      # app.request() ベース
            └── kodawari-route.test.ts   # app.request() ベース
```

**Structure Decision**: 既存の 4 層構造 (Constitution I) を維持し、各層に必要なだけ
ファイルを追加する。Domain / Use Case には対応するテストを `__test__/` 配下に置く。
Infrastructure 層の D1 実装に対しては unit テストを書かず、Presentation 層の
`app.request()` テストで in-memory fake repository に差し替えた状態で検証する
(research R7 / Constitution II の解釈)。

## Complexity Tracking

> 違反なし。Constitution Check は全 PASS。記載項目なし。
