---

description: "Task list for 002-backend-api"
---

# Tasks: バックエンド API (ユーザー登録 + こだわり管理)

**Input**: Design documents from `/specs/002-backend-api/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md
**Tests**: 必須（Constitution II `Test-First` が NON-NEGOTIABLE。Domain / Use Case 層の Red→Green を履歴で残す）

**Organization**: User Story (US1〜US3) 単位にグループ化。Phase 1〜2 を完了後、各 Phase はおおよそ独立にテスト可能。

## Format

`- [ ] T### [P?] [USx?] 説明 + ファイルパス`

- [P]: 並列実行可
- [USx]: User Story phase の場合のみ
- パスは plan.md の Project Structure に従う

## Path Conventions

- すべて [backend/](backend/) workspace 配下
- Domain: `backend/src/domain/**`
- Use Case: `backend/src/usecase/**`
- Infrastructure: `backend/src/infrastructure/**`
- Presentation: `backend/src/presentation/**`
- Tests: 各レイヤ直下 `__test__/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 002 の前提となる依存追加と D1 接続の準備

- [X] T001 `backend/package.json` に依存 `zod ^3.23.0` を追加し、ルートで `corepack yarn install` を実行
- [X] T002 `backend/wrangler.toml` に `[[d1_databases]]` セクションを追加: `binding = "DB"`, `database_name = "kodawari-hub-db"`, `database_id = "<TODO: ローカル作成後に転記>"`, `migrations_dir = "migrations"`
- [X] T003 [P] `backend/migrations/0001_initial.sql` を作成 (data-model.md の DDL: `users` / `kodawari` テーブル + `users_session_token_idx` / `kodawari_user_id_idx`)
- [X] T004 README の Run 節 (または `specs/002-backend-api/quickstart.md` への参照) に「`corepack yarn wrangler d1 create kodawari-hub-db` → database_id を `wrangler.toml` に転記 → `corepack yarn wrangler d1 migrations apply kodawari-hub-db --local` の 3 ステップが初回のみ必要」を追記
- [X] T004a [P] ルート `eslint.config.js` の `backend/**` override に `no-restricted-imports` ルールを追加し、`'hono/cors'` の import を構造的に禁止する (FR-015 の能動的検証)。本番エントリで誤って CORS ミドルウェアを後付けされても CI が赤くなる

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 全 User Story が依存する Domain 値オブジェクト・リポジトリ interface・DI 基盤を整える

**⚠️ CRITICAL**: 本 Phase 完了まで Phase 3 以降の US タスクは開始してはならない

### Test-First (Domain 層、Red 状態でコミット)

- [X] T005 [P] [backend/src/domain/__test__/grapheme.test.ts](backend/src/domain/__test__/grapheme.test.ts) を作成: `graphemeLength("")=0`, `graphemeLength("abc")=3`, `graphemeLength("が")=1` (NFD 合成も含む), `graphemeLength("👨‍👩‍👧‍👦")=1` を期待する 4 件以上。`../grapheme` を import するため Red になる。Red 状態で 1 コミット
- [X] T006 [P] [backend/src/domain/__test__/nickname.test.ts](backend/src/domain/__test__/nickname.test.ts) を作成: `Nickname.parse(...)` の境界テスト ─ 空文字 / 空白のみ / 1 文字 / 20 文字 / 21 文字 / 絵文字 20 個 を網羅。Red 状態で 1 コミット
- [X] T007 [P] [backend/src/domain/__test__/kodawari-text.test.ts](backend/src/domain/__test__/kodawari-text.test.ts) を作成: `KodawariText.parse(...)` の 1 / 100 / 101 / 空白のみ / 改行を含む文字列を網羅。Red 状態で 1 コミット

### Implementation (Domain 層、Green にする)

- [X] T008 [backend/src/domain/grapheme.ts](backend/src/domain/grapheme.ts) を実装: `new Intl.Segmenter('ja', { granularity: 'grapheme' })` をモジュールスコープで 1 度生成し `graphemeLength(s)` を export。T005 を Green にする
- [X] T009 [P] [backend/src/domain/nickname.ts](backend/src/domain/nickname.ts) を実装: `Nickname.parse(input: unknown): { ok: true; value: string } | { ok: false; code: 'VALIDATION_ERROR'; message: string }` を export。`graphemeLength` を使用し 1〜20 を検証。T006 を Green にする
- [X] T010 [P] [backend/src/domain/kodawari-text.ts](backend/src/domain/kodawari-text.ts) を実装: `KodawariText.parse(input: unknown)` を `Nickname.parse` と同形式で実装、上限 100。T007 を Green にする

### Domain 型 + Interface (テスト無し、型のみ)

- [X] T011 [P] [backend/src/domain/user.ts](backend/src/domain/user.ts) と [backend/src/domain/kodawari.ts](backend/src/domain/kodawari.ts) に entity 型 (data-model.md 通り) を export。`User = { id; nickname; sessionToken; createdAt }`、`Kodawari = { id; userId; frontText; backText; createdAt; updatedAt }`
- [X] T012 [backend/src/domain/repositories.ts](backend/src/domain/repositories.ts) に `UserRepository` / `KodawariRepository` interface を export (data-model.md §「リポジトリ interface」のシグネチャをそのまま)

### Infrastructure 補助・DI 基盤

- [X] T013 [P] [backend/src/infrastructure/id.ts](backend/src/infrastructure/id.ts) に `generateUserId()` / `generateKodawariId()` / `generateSessionToken()` を実装 (`crypto.randomUUID()` をそれぞれ呼ぶだけ)
- [X] T014 [backend/src/infrastructure/in-memory-repositories.ts](backend/src/infrastructure/in-memory-repositories.ts) に `InMemoryUserRepository` / `InMemoryKodawariRepository` を実装 (`Map<string, User>` ベース)。これは Use Case 単体テストと Presentation 統合テストの両方から使用する
- [X] T015 [backend/src/presentation/session.ts](backend/src/presentation/session.ts) に `getSessionToken(c)` / `setSessionCookie(c, token)` / `clearSessionCookie(c)` を実装 (Hono の `getCookie` / `setCookie` を `httpOnly`/`secure`/`sameSite:'Strict'`/`path:'/'`/`maxAge: 31536000` 共通属性でラップ)
- [X] T016 DI 確定 (research R11): (a) [backend/src/infrastructure/d1-deps.ts](backend/src/infrastructure/d1-deps.ts) に `d1Deps(env: { DB: D1Database }): Deps` を新設、(b) [backend/src/index.ts](backend/src/index.ts) を以下にリファクタ — `createApp(deps: { userRepo, kodawariRepo, idGen, clock }): Hono` を **named export** で実装し、既存の `/api/health` も新ファクトリ経由でマウント。createApp 内で **全ルートに先んじて** `app.use('*', async (c, next) => { await next(); c.header('Cache-Control', 'no-store'); })` を仕込み全レスポンスに `Cache-Control: no-store` を付与 (FR-012)。default export は Workers ExportedHandler 形式: `export default { async fetch(req, env, ctx) { return createApp(d1Deps(env)).fetch(req, env, ctx); } }` (env は per-request)。Hono の `c.set` / `c.get` による DI は使用禁止

**Checkpoint**: Domain 検証 / DI 基盤 / 共通 Cookie ヘルパが揃った状態。各 US は in-memory リポを使ってテスト可能。

---

## Phase 3: User Story 1 - 初訪問者のニックネーム登録 + 自分情報取得 (Priority: P1) 🎯 MVP

**Goal**: `POST /api/users` でセッション発行、`GET /api/users/me` で取得できる

**Independent Test**: 新規 curl で `POST /api/users -d '{"nickname":"やまだ"}'` → `Set-Cookie: session_token=...` を受け取り、続く `-b` 付き GET で `{"user":{"id":"...","nickname":"やまだ"}}` が返る。Cookie 無しの GET は 401。`session_token` 保持中の再 POST は 409。

### Tests for User Story 1 (Constitution II により MUST) ⚠️

- [X] T017 [US1] [backend/src/usecase/__test__/register-user.test.ts](backend/src/usecase/__test__/register-user.test.ts) を作成 (Red): `InMemoryUserRepository` 注入版で「正常登録 → User と sessionToken が返る」「`Nickname.parse` 失敗時に `VALIDATION_ERROR` を返す」「既存セッションが渡された時に `SESSION_ALREADY_EXISTS` を返す」3 ケース最低限
- [X] T018 [P] [US1] [backend/src/usecase/__test__/get-me.test.ts](backend/src/usecase/__test__/get-me.test.ts) を作成 (Red): 「有効 token で User を返す」「未指定 / 無効 token で `UNAUTHORIZED` を返す」2 ケース

### Use Case 実装 (Green にする)

- [X] T019 [US1] [backend/src/usecase/register-user.ts](backend/src/usecase/register-user.ts) を実装: `Nickname.parse` → 既存 session 確認 (input.existingSessionToken が渡され、対応 User が存在すれば 409) → `userRepo.create({ nickname })` → `{ ok: true; user; sessionToken }` を返す
- [X] T020 [P] [US1] [backend/src/usecase/get-me.ts](backend/src/usecase/get-me.ts) を実装: token 無 / 対応 User 無で `UNAUTHORIZED` を返し、見つかれば `{ ok: true; user }` を返す

### Infrastructure D1 実装 (テスト対象外、本番経路)

- [X] T021 [US1] [backend/src/infrastructure/d1-user-repository.ts](backend/src/infrastructure/d1-user-repository.ts) に `D1UserRepository` を実装: `create` は `INSERT INTO users (id, nickname, session_token, created_at) VALUES (?,?,?,?)`、`findBySessionToken` は `SELECT id, nickname FROM users WHERE session_token = ?`

### Presentation (HTTP テスト → 実装)

- [X] T022 [US1] [backend/src/presentation/__test__/users-route.test.ts](backend/src/presentation/__test__/users-route.test.ts) を作成 (Red): `app.request()` で contracts/api-users.md の全シナリオ (201 with Set-Cookie / 400 / 409 / GET 200 / GET 401) を検証。fake repo を注入。**追加アサーション**: (a) すべての成功レスポンスに `Cache-Control: no-store` ヘッダがあること (FR-012)、(b) `access-control-allow-origin` ヘッダが付かないこと (FR-015)、(c) 401 / 409 レスポンス body に `id` / `sessionToken` / `createdAt` キーが含まれないこと (SC-004)
- [X] T023 [US1] [backend/src/presentation/users-route.ts](backend/src/presentation/users-route.ts) を実装: `POST /users` (= `/api/users`) と `GET /users/me` を実装。Body parse に Zod を使用、Cookie 取出しは `session.ts` のヘルパ経由、Use Case を呼んで結果を 201 / 200 / 400 / 401 / 409 / 500 にマップ
- [X] T024 [US1] [backend/src/index.ts](backend/src/index.ts) の `createApp` に `app.route('/api', usersRoute)` を追加 (1 行)、`d1Deps(env)` で D1UserRepository を組み立てるブートストラップも追加

**Checkpoint**: US1 が単独で機能。`yarn test` で全テスト (新規 + 既存 health) PASS。curl スモークも疎通

---

## Phase 4: User Story 2 - 自分のこだわり upsert / 取得 / 削除 (Priority: P1)

**Goal**: 認証済み利用者が自分のこだわりを 1 件 (常に 1 件) 持てる。再 PUT は上書き、DELETE は冪等

**Independent Test**: 5-3〜5-6 の curl 列で「未登録 → PUT 201 → PUT 200 (上書き) → DELETE 204 → GET `{"kodawari":null}`」を確認

### Tests (Red)

- [X] T025 [P] [US2] [backend/src/usecase/__test__/get-my-kodawari.test.ts](backend/src/usecase/__test__/get-my-kodawari.test.ts) を作成: 「登録あり→正常返却」「登録なし→`{ ok: true; kodawari: null }` を返す」「未認証→`UNAUTHORIZED`」3 ケース
- [X] T026 [P] [US2] [backend/src/usecase/__test__/upsert-my-kodawari.test.ts](backend/src/usecase/__test__/upsert-my-kodawari.test.ts) を作成: 「新規→`created: true`」「既存→`created: false`」「`KodawariText.parse` 失敗→`VALIDATION_ERROR`」「未認証→`UNAUTHORIZED`」4 ケース
- [X] T027 [P] [US2] [backend/src/usecase/__test__/delete-my-kodawari.test.ts](backend/src/usecase/__test__/delete-my-kodawari.test.ts) を作成: 「対象あり→削除成功」「対象なし→成功 (冪等)」「未認証→`UNAUTHORIZED`」3 ケース

### Use Case 実装 (Green)

- [X] T028 [US2] [backend/src/usecase/get-my-kodawari.ts](backend/src/usecase/get-my-kodawari.ts) を実装: token から User 解決 → `kodawariRepo.findByUserId(userId)` → `{ ok: true; kodawari: <値 or null> }`
- [X] T029 [P] [US2] [backend/src/usecase/upsert-my-kodawari.ts](backend/src/usecase/upsert-my-kodawari.ts) を実装: `KodawariText.parse` × 2 → User 解決 → 既存有無を `findByUserId` で確認 → `upsert` 呼び出し → `{ ok: true; created: boolean; kodawari }`
- [X] T030 [P] [US2] [backend/src/usecase/delete-my-kodawari.ts](backend/src/usecase/delete-my-kodawari.ts) を実装: User 解決 → `deleteByUserId` 呼び出し → `{ ok: true }`

### Infrastructure D1 実装

- [X] T031 [US2] [backend/src/infrastructure/d1-kodawari-repository.ts](backend/src/infrastructure/d1-kodawari-repository.ts) に `D1KodawariRepository` の `findByUserId`, `upsert`, `deleteByUserId` を実装。`upsert` は `INSERT INTO kodawari (...) VALUES (...) ON CONFLICT(user_id) DO UPDATE SET front_text=excluded.front_text, back_text=excluded.back_text, updated_at=excluded.updated_at RETURNING ...` を使用 (D1 サポート確認: `RETURNING` 対応版を使用)。`listRandom` は本 Phase では未実装でも構わない (US3 で追加)

### Presentation

- [X] T032 [US2] [backend/src/presentation/__test__/kodawari-route.test.ts](backend/src/presentation/__test__/kodawari-route.test.ts) を作成 (Red): contracts/api-kodawari.md の 3〜4 番 (`GET/PUT/DELETE /api/kodawari/me`) を網羅。201 / 200 / 204 / 400 / 401 をすべて検証。**追加アサーション**: (a) 全レスポンスに `Cache-Control: no-store` (FR-012)、(b) `access-control-allow-origin` 不出力 (FR-015)、(c) 401 body に `id` / `sessionToken` / `userId` / `createdAt` が含まれない (SC-004)
- [X] T033 [US2] [backend/src/presentation/kodawari-route.ts](backend/src/presentation/kodawari-route.ts) に `GET /me`, `PUT /me`, `DELETE /me` を実装。PUT は Use Case の `created` フラグで 201 / 200 を分岐、DELETE は 204 を返す
- [X] T034 [US2] `backend/src/index.ts` の `createApp` に `app.route('/api/kodawari', kodawariRoute)` を追加。`d1Deps(env)` で `D1KodawariRepository` も組み込む

**Checkpoint**: US2 完了。`yarn test` で新規 6 件以上のテスト PASS

---

## Phase 5: User Story 3 - 全こだわりランダム順閲覧 (Priority: P1)

**Goal**: 認証不要で全こだわりがランダム順に取得できる。`limit` 1〜50 クランプ

**Independent Test**: 複数ユーザーで PUT した後、未認証 `GET /api/kodawari?limit=20` を連続して呼び順序が変わること、limit 上限超でも 50 件以下が返ることを確認

### Tests (Red)

- [X] T035 [US3] [backend/src/usecase/__test__/list-kodawari.test.ts](backend/src/usecase/__test__/list-kodawari.test.ts) を作成: 「`limit` 未指定で 50 件まで」「`limit=100` でも 50 にクランプ」「`limit=0` / 負値 / 非数で `VALIDATION_ERROR`」「`nickname` を join した形で返る」「0 件でも空配列で返る」5 ケース最低限

### Use Case + Infrastructure

- [X] T036 [US3] [backend/src/usecase/list-kodawari.ts](backend/src/usecase/list-kodawari.ts) を実装: `limit` 検証 (数値, ≥1) → 51 以上を 50 に丸める → `kodawariRepo.listRandom(limitClamped)` を呼び `{ ok: true; items }` を返す
- [X] T037 [US3] [backend/src/infrastructure/d1-kodawari-repository.ts](backend/src/infrastructure/d1-kodawari-repository.ts) の `listRandom(limit)` を実装: `SELECT k.id, k.front_text AS frontText, k.back_text AS backText, u.nickname FROM kodawari k JOIN users u ON u.id = k.user_id ORDER BY RANDOM() LIMIT ?` を `prepare().bind(limit).all()` で実行

### Presentation

- [X] T038 [US3] [backend/src/presentation/__test__/kodawari-route.test.ts](backend/src/presentation/__test__/kodawari-route.test.ts) に `GET /api/kodawari` のシナリオを追記 (Red): 200 + 配列、limit クランプ、`Cache-Control: no-store` ヘッダ、0 件時の `{"items":[]}` を検証
- [X] T039 [US3] `backend/src/presentation/kodawari-route.ts` に `GET /` (= `/api/kodawari`) を追加実装 (認証不要、Use Case を呼び 200 を返す。`Cache-Control: no-store` を明示)

**Checkpoint**: US3 完了。Use Case 6 件 + Domain 値オブジェクト 2 件 + Presentation 統合 2 件のテストが全て緑

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: ローカル検証・README 補完・最終ハーネス確認

- [X] T040 [P] [README.md](README.md) の "Run" 節に「`backend/wrangler.toml` の `database_id` を初回のみ手動で設定する手順」「`wrangler d1 migrations apply ... --local` を実行する手順」を 002-backend-api の `quickstart.md` への参照と共に追記
- [X] T041 [P] ローカルで `corepack yarn wrangler d1 create kodawari-hub-db` を実行、`database_id` を `backend/wrangler.toml` に手書きで反映 (実環境作業のため AI ではなくユーザー実施)
- [X] T042 [P] `corepack yarn wrangler d1 migrations apply kodawari-hub-db --local` を実行、テーブル作成を確認
- [X] T043 [P] 2 ターミナルで `yarn dev:backend` / `yarn dev:frontend` を起動、`specs/002-backend-api/quickstart.md` §5-1〜5-6 の curl を順に実行し、すべて期待値通りであることを確認 (SC-001/2/3/4/5)
- [X] T044 git log で Domain 値オブジェクトと各 Use Case の Red→Green が 2 コミットずつ並んでいることを `git log --oneline backend/src/domain backend/src/usecase` 等で確認 (Constitution II 証跡)
- [X] T045 final: ルートで `corepack yarn lint && corepack yarn test` を実行、両者 exit 0、テスト件数が 001 時点比で 12 件以上増えていることを確認

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 即時開始可
- **Phase 2 (Foundational)**: Phase 1 完了後。全 US を block
- **Phase 3 (US1)**: Phase 2 完了後。MVP 経路
- **Phase 4 (US2)**: Phase 2 完了後。実務上は US1 完了後の方が curl テストが楽 (Cookie が手元にあるので)
- **Phase 5 (US3)**: Phase 4 完了後 (D1KodawariRepository の listRandom を追加する形のため、Repository ファイルの並行編集を避けたい)
- **Phase 6 (Polish)**: 全 US 完了後

### User Story Dependencies

- **US1**: Phase 2 完了で開始可。他 US に依存しない
- **US2**: Phase 2 完了で開始可だが、US1 完了後にやる方が curl による手動検証が楽
- **US3**: US2 の `D1KodawariRepository` ファイルに `listRandom` メソッドを足す形のため、US2 完了後

### Within Each User Story (Test-First 厳守)

- Domain / Use Case の **テストを Red 状態で先にコミット** → 実装で Green
- Use Case → Presentation route → `index.ts` での wiring の順
- Infrastructure D1 実装は Use Case Green の後 (Use Case はテスト用 fake で開発、本番経路は別途)

### Parallel Opportunities

- **Phase 2**: T005 / T006 / T007 (各 Red テスト、別ファイル)、T009 / T010 (Domain 実装、別ファイル)、T011 / T013 (型と ID 生成、別ファイル) は並列可
- **Phase 3**: T018 (get-me test) は T017 (register-user test) と並列可、T020 (get-me impl) も T019 と並列可
- **Phase 4**: T025 / T026 / T027 (Use Case test ×3)、T029 / T030 (Use Case impl 2 件、`upsert` / `delete`) は並列可
- **Phase 6**: T040 / T041 / T042 / T043 は並列可

---

## Parallel Example: Phase 2

```text
T005 (grapheme test)        ─┐
T006 (nickname test)        ─┤
T007 (kodawari-text test)   ─┤  並列実行可 (Red コミット)
T011 (entity 型)             ─┤
T013 (id.ts)                ─┘
```

```text
T008 (grapheme impl)         ← T005 完了後
T009 (nickname impl)         ← T006 完了後 (T008 にも依存)
T010 (kodawari-text impl)    ← T007 完了後 (T008 にも依存)
```

---

## Implementation Strategy

### MVP First (US1 のみ)

1. Phase 1 完了
2. Phase 2 完了 (Domain + DI 基盤)
3. Phase 3 完了 (US1)
4. **STOP & VALIDATE**: `POST /api/users` + `GET /api/users/me` の curl 疎通
5. ここで PR を区切るのも選択肢 (002a としてマージ → 002b で US2/US3)

### Incremental Delivery

1. MVP (US1) 後、US2 追加 → こだわり個人 CRUD 完成
2. US3 追加 → 公開閲覧完成
3. Polish で README / quickstart 整備、PR レビュー

### Solo Developer Strategy

- Phase 1 + 2 を 1 イテレーション
- Phase 3 (US1) で「Red→Green→Wire→curl 疎通」サイクルを 1 周
- Phase 4 / 5 で同じサイクルを繰り返す
- Phase 6 を 1 PR で仕上げる

---

## Notes

- Constitution II の Red→Green を、Domain 値オブジェクト 3 件 + Use Case 6 件の **各々で 2 コミット** に分解する。tasks.md 上は 1 タスク = 1 ファイル単位だが、コミット境界は Red と Green で必ず分けること
- Lint / Test はサブエージェントで実行し、`ERROR / WHY / FIX / EXAMPLE` フォーマットで主スレッドに返す (CLAUDE.md ルール)
- D1 への接続を伴う `wrangler d1 ...` 系コマンドは AI ではなくユーザーがローカルで実行する (T041 / T042 / T043)
- Domain / Use Case は Workers ランタイム依存を持たせない (Constitution I)。`Intl.Segmenter` は標準 Web 機能のため Domain 利用 OK
- Presentation テスト (`app.request()`) は env 差し込みで fake を渡す。D1 接続はしないので Vitest の `environment: 'node'` のままで動く
