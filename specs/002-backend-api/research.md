# Phase 0 Research: バックエンド API (ユーザー登録 + こだわり管理)

Clarifications で API 契約レベルの曖昧点は解消済み。本ファイルでは実装上の選択肢で
調査が必要だった事項を「Decision / Rationale / Alternatives considered」で残す。

## R1. データアクセス層: ORM か生 SQL か

- **Decision**: 生の D1 `prepared statement` (`c.env.DB.prepare(sql).bind(...).run()` / `.first()` /
  `.all()`) を `infrastructure/` に閉じ込めて使う。Drizzle / Kysely 等の ORM は導入しない。
- **Rationale**:
  - テーブルが 2 つ、固有クエリも 8〜10 個程度。ORM の抽象化メリットがバンドルサイズと学習コストを上回らない。
  - Constitution I が要求する依存方向（Domain / Use Case が ORM に依存しない）は、リポジトリ interface を
    Domain に置き、SQL は Infrastructure に閉じる構造で素朴に成立する。
  - 教材プロジェクトとして「Workers 上で D1 を素手で叩く」過程の見通しが良い。
- **Alternatives considered**:
  - Drizzle ORM: 型安全な SQL ビルダで魅力的だが、`drizzle-kit` のマイグレーション運用と Wrangler の運用を
    並行で覚えるコストが MVP では過剰。
  - Kysely: 型安全クエリビルダ。同上、依存追加を避けたい段階。

## R2. マイグレーション運用

- **Decision**: `wrangler d1 migrations` を採用。`backend/migrations/0001_initial.sql` を作成し、
  ローカルは `wrangler d1 migrations apply <db> --local`、本番は `--remote` で適用する。
  本仕様では本番デプロイは対象外のためローカル適用のみ実装手順に含める。
- **Rationale**: Wrangler 公式機能で追加依存ゼロ。SQL ファイルベースで履歴管理が明示的。
- **Alternatives considered**:
  - drizzle-kit / atlas: ORM とセットで導入する場合の候補。R1 で ORM を採らないため不要。

## R3. 入力バリデーション

- **Decision**: Zod を導入し、Presentation 層で「HTTP 入力 → Use Case 入力 DTO」へのパースに使う。
  Domain 値オブジェクト (`Nickname.parse` / `KodawariText.parse`) は Zod を介さず手書きの判定で実装し、
  Zod 失敗時と Domain 検証失敗時の双方を FR-013 統一フォーマットに変換する。
- **Rationale**:
  - Hono と Zod の組み合わせは事実上のデファクトで、`@hono/zod-validator` 等のミドルウェアも豊富。
  - Domain 値オブジェクトを Zod に直接生やすと「Domain が Zod に依存する」ことになり Constitution I に反するため、Domain は手書き判定、Presentation 境界のみ Zod、という分業にする。
- **Alternatives considered**:
  - hand-written everywhere: バンドル増えずに済むが、JSON 構造のバリデーション（"必須 / 余分なキー禁止" 等）が手書きで嵩む。
  - Valibot: Zod と同等で軽量だが採用事例数で Zod 優位。教材性も Zod の方が高い。

## R4. 文字数判定 (Intl.Segmenter)

- **Decision**: `domain/grapheme.ts` に `graphemeLength(s: string): number` を定義し、
  `new Intl.Segmenter('ja', { granularity: 'grapheme' })` を 1 度だけ生成・再利用する。
  Workers ランタイムは `Intl.Segmenter` をサポート済み。
- **Rationale**: Clarifications Q1 の決定。実装は 5 行未満で済み、`Intl.Segmenter` インスタンス生成コストは
  モジュールスコープで償却される。
- **Alternatives considered**:
  - `grapheme-splitter` npm パッケージ: 依存追加が無駄。`Intl.Segmenter` がランタイム標準で利用可能。

## R5. セッショントークン生成

- **Decision**: `crypto.randomUUID()` (Workers / Web Crypto 標準) を使用。`infrastructure/id.ts` に
  `generateSessionToken()`, `generateUserId()`, `generateKodawariId()` の 3 関数を置き、すべて
  `crypto.randomUUID()` ベースで実装する。
- **Rationale**: 暗号論的乱数源 (Constitution / FR-014 を満たす)。バインディングや外部依存不要。
  UUID v4 の衝突確率は実用的に無視できる。
- **Alternatives considered**:
  - `crypto.getRandomValues(new Uint8Array(32))` → base64url: より長いトークン。長すぎる Cookie は
    送信オーバーヘッドが増える。UUID 36 文字で十分。

## R6. Cookie 読み書き

- **Decision**: Hono 同梱の `import { getCookie, setCookie } from 'hono/cookie'` を Presentation 層
  (`presentation/session.ts`) でラップして使用。属性は `httpOnly: true, secure: true,
  sameSite: 'Strict', path: '/', maxAge: 60 * 60 * 24 * 365` を共通化。
- **Rationale**: Hono 公式の helper でクロスプラットフォームで動作。spec FR-001 を満たす属性を一元定義
  すれば取り違えが起きない。
- **Alternatives considered**:
  - 手書きで `Set-Cookie` ヘッダ組み立て: 属性のタイポリスク。

## R7. テスト戦略 (D1 / Infrastructure 層をどうするか)

- **Decision**: D1 実装 (`d1-user-repository.ts` / `d1-kodawari-repository.ts`) は **本仕様の Vitest
  対象外**。Domain / Use Case / Presentation の 3 層に対しテストを書き、Presentation テストでは
  `in-memory-repositories.ts` の fake を `app.request()` の env 経由で渡す。本番 D1 への適用検証は
  ローカル `wrangler dev` での手動スモーク (quickstart.md) で行う。
- **Rationale**:
  - Constitution II が必須化するのは Domain / Use Case の Red→Green。Infrastructure 層はそれ自身が
    「フレームワーク・DB との結合点」であり、Constitution II の主対象ではない。
  - D1 を Vitest で動かすには `@cloudflare/vitest-pool-workers` の設定が必要で、現状の ESLint / Vitest 構成に
    変更を加える必要がある。MVP のスコープ (YAGNI / Constitution IV) を超える。
  - `in-memory-repositories.ts` を fake として用意することで、Presentation 層の HTTP テストは
    `app.request()` で完結し、リクエスト/レスポンスの正当性を担保できる。
- **Alternatives considered**:
  - `@cloudflare/vitest-pool-workers` 導入: 将来の機能追加で本格的に必要になった段階で別仕様として扱う。
  - SQLite を Node 直で起動して repository を実テスト: D1 と SQL 方言が部分的に異なり、最終的に
    リスクが残るため工数の割に得るものが少ない。

## R8. `GET /api/kodawari` の既定 limit

- **Decision**: 既定 `limit = 50`。クライアントが指定する場合は 1〜50 の範囲にクランプ
  (50 を超える指定も静かに 50 へ丸める)。spec の Assumptions に書いた値を確定する。
- **Rationale**:
  - SC-002 (p95 500ms / 100KB ペイロード) を満たすため、1 件あたり ~500 バイト想定で 50 件 ≈ 25KB に収まる。
  - 50 件あればトップ画面で「次のセット」を押す体験リズムを設計できる (idea の UI モック想定)。
- **Alternatives considered**:
  - 30 件: 安全側に振り過ぎでスクロール体験が貧弱になる。
  - 100 件: ペイロードが膨らみ、SC-002 を満たしにくくなる。

## R9. ランダム順の実装

- **Decision**: D1 の `ORDER BY RANDOM() LIMIT ?` を使う。リクエストごとに新しいシードで並び替わる。
- **Rationale**:
  - SQLite (D1) の `RANDOM()` は十分に均一。母集団 1000 件規模では性能問題なし。
  - サーバ側で配列を取得後にシャッフルする方式と比較し、SELECT 段階で件数を絞れる分メモリ効率が良い。
- **Alternatives considered**:
  - 全件取得 → Fisher-Yates シャッフル: メモリ非効率、ペイロード上限と相性が悪い。
  - シード付きランダム: 「同じシードでは同じ順」が必要な UX 要件はないので不要。

## R10. リポジトリ interface の置き場所

- **Decision**: `backend/src/domain/repositories.ts` に `UserRepository`, `KodawariRepository`
  の interface だけを置く。実装は `infrastructure/` 配下、テスト用 fake は同じく
  `infrastructure/in-memory-repositories.ts` に置く。Domain は interface を export する一方、
  Domain 自身は実装を import しない。
- **Rationale**: Constitution I の依存方向（外側 → 内側）を素朴に成立させるための最短経路。
  Use Case は interface を import して受け取り、Presentation でコンポジションする。
- **Alternatives considered**:
  - interface も Use Case 配下: Domain 純度は上がるが、複数 Use Case で共有する型を Use Case 配下に置くと層を跨ぐ命名衝突が起きやすい。

## R11. 依存注入 (Hono Context への注入)

- **Decision**: `createApp(deps: { userRepo, kodawariRepo, idGen, clock }): Hono` のファクトリ関数をテスト・本番共通の合成点にする。テストは fake repository を直接 `createApp(fakeDeps)` に渡し、本番は `infrastructure/d1-deps.ts` の `d1Deps(env: { DB })` ヘルパで D1 リポジトリを組み立て、Workers default export を `{ async fetch(req, env, ctx) { return createApp(d1Deps(env)).fetch(req, env, ctx); } }` の薄い ExportedHandler とする。Hono Context の `c.set` / `c.get` による middleware DI は使わない。
- **Rationale**: Workers の `env` は per-request に渡るパラメータのため、`createApp(d1Deps(env))` は fetch ハンドラ内で呼ぶ。`c.set` 経由の middleware DI は型推論が弱く、テストで fake を差し込む順序制御も難しいため採らない。Hono インスタンス生成のコストは無視できる。
- **Alternatives considered**:
  - ミドルウェアで `c.set('userRepo', ...)`: middleware の評価順とテスト時の差し込みが複雑化。Hono Context の `Variables` 型整備も必要で YAGNI に反する。
  - 各ルートで `new D1UserRepository(c.env.DB)`: シンプルだがテストで fake に差し替える穴がなくなる。

## R12. CI 上での D1 マイグレーション

- **Decision**: 本仕様の CI ジョブには D1 マイグレーションのステップを **含めない**。Lint と Test
  だけで完結させる。D1 関連は手元の `wrangler dev` でのみ検証する。
- **Rationale**:
  - CI のジョブが扱うのは TypeScript の lint / test のみ。マイグレーション適用は本番運用での話で、
    CI のスコープ外 (Constitution III の "CI でハーネス信号" の責務範囲)。
  - 将来本番デプロイを自動化する段階で `wrangler d1 migrations apply --remote` の専用ジョブを別仕様で追加する。
- **Alternatives considered**:
  - CI で `wrangler d1 migrations apply --local` を試走: D1 ローカルが GitHub runner で動く保証は薄い (workerd 起動要)。コストに見合う安心は得られない。
