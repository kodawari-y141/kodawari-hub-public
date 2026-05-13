<!--
Sync Impact Report
==================
Version change: (initial) → 1.0.0
Bump rationale: 初版採択。プレースホルダのみのテンプレートから 5 原則 + 補足セクションを定義したため MAJOR を 1 に確定。

Principles defined (initial set):
- I. Clean Architecture (Layer Boundaries & Dependency Rule)
- II. Test-First Development (NON-NEGOTIABLE)
- III. Harness Engineering via ESLint & Vitest
- IV. YAGNI / Minimum Viable Implementation
- V. Cloudflare-Aligned Stack Selection

Added sections:
- Technology & Operational Constraints
- Development Workflow & Quality Gates
- Governance

Removed sections: なし（テンプレートのプレースホルダを置換）

Templates requiring updates:
- ✅ .specify/templates/plan-template.md — Constitution Check ゲート文言は本憲法の各原則ID（I〜V）で参照可能。実プラン作成時に各原則の遵守チェック項目を埋める運用で整合。
- ✅ .specify/templates/spec-template.md — 仕様テンプレートは技術非依存の要件記述に限定されており、本憲法と直接の矛盾なし。
- ✅ .specify/templates/tasks-template.md — テストタスクが OPTIONAL の前提でテンプレート化されているが、本憲法では Test-First を NON-NEGOTIABLE とする。/speckit.tasks 実行時は本憲法に従いテストタスクを必須として生成する運用ルールで整合（テンプレ自体の書換は不要）。
- ✅ CLAUDE.md — 「テストは原則サブエージェントで実施」「日本語応答」の既存ルールと矛盾なし。
- ⚠ README.md / docs/quickstart.md — 現時点で未作成。スキャフォールド完了後に憲法参照リンクを追加する。

Deferred TODOs: なし
-->

# Kodawari Hub Constitution

Kodawari Hub は「ユーザーのこだわりを登録・閲覧できる Web アプリ」を題材に、
Spec Kit によるハーネスエンジニアリングの実演を兼ねる学習プロジェクトである。
本憲法は実装・設計・レビュー・運用に関する不可侵の規範を定める。

## Core Principles

### I. Clean Architecture (Layer Boundaries & Dependency Rule)

バックエンドは Domain / Use Case / Infrastructure / Presentation の 4 層に分離し、
依存方向は常に「外側 → 内側」とする。Domain と Use Case は Cloudflare / Hono / D1
等のフレームワーク・インフラに依存してはならない (MUST NOT)。フロントエンドと
バックエンドは Yarn workspaces 上で物理的に分離する (MUST)。

Rationale: ビジネスロジックを Cloudflare / Hono の進化やテスト容易性のためのモック
からも切り離し、テストファーストを成立させるための前提条件である。逆依存を許せば
Use Case のテストが Cloudflare ランタイムに引きずられ、原則 II が破綻する。

### II. Test-First Development (NON-NEGOTIABLE)

Domain 層と Use Case 層のすべての挙動は、対応する Vitest のテストを Red 状態で
先に書き、その後に最小実装で Green を成立させ、必要に応じて Refactor する
Red-Green-Refactor サイクルで開発する (MUST)。テストの後追い実装、
テストの無い PR のマージ、テストのスキップによるグリーン化は禁止 (MUST NOT)。
テストは各モジュール直下の `__test__/` に配置する (MUST)。

Rationale: 仕様の曖昧さを実装より早く露出させるため、また AI を含むハーネスへ
明確な失敗信号を渡すために TDD は必須。Infrastructure / Presentation 層は実環境
依存が強いため、テスト対象としては Domain / Use Case を最優先する。

### III. Harness Engineering via ESLint & Vitest

ESLint と Vitest を「実行可能なフィードバックループ」として扱い、その出力を
人・サブエージェント双方が解釈できる形に保つ (MUST)。CI (GitHub Actions) は
push および PR に対して ESLint と Vitest を実行し、いずれかが失敗した PR は
マージ不可とする (MUST)。Lint / テスト失敗時の報告フォーマットは CLAUDE.md
規定の `ERROR / WHY / FIX / EXAMPLE` を用いる (MUST)。エラー抑止コメントや
`eslint-disable` の常用、`it.skip` / `test.todo` による恒久回避は禁止
(MUST NOT)。

Rationale: ハーネスエンジニアリングの本質は「機械可読な失敗信号を高頻度で得て、
それを設計判断に反映する」ことにある。信号を黙らせる行為はハーネス自体の
信頼性を破壊する。

### IV. YAGNI / Minimum Viable Implementation

実装対象は `idea/scope.md` に記された MVP スコープ（3 画面・こだわりの登録/編集
/削除・自動スクロール + カード裏返し）に限定する (MUST)。認証（ニックネーム
ベースのセッションを除く）、プロフィール、検索、ソーシャル機能、管理画面、
通知、画像アップロード等は v1 のスコープ外であり、要件として現れない限り
実装してはならない (MUST NOT)。「将来必要になりそう」を理由とする抽象化・
設定項目・フラグ・拡張ポイントの先取り実装は禁止 (MUST NOT)。

Rationale: 学習目的のプロジェクトであり、Spec Kit のフローと TDD の効果を
観察するためには、スコープを意図的に絞り、Spec → Plan → Tasks の改訂を
通じてのみスコープを広げる必要がある。

### V. Cloudflare-Aligned Stack Selection

技術選定は Cloudflare 上での運用 (Pages + Workers + D1) を前提に行う (MUST)。
バックエンドは Hono on Cloudflare Workers、フロントエンドは React + Vite on
Cloudflare Pages、データベースは Cloudflare D1 (SQLite) を採用する (MUST)。
Workers 上で動作しないライブラリ（Node 専用 API、長時間プロセスを要するもの、
バンドルサイズの極端に大きい依存）を Backend に導入してはならない (MUST NOT)。
セッションは Cookie (HttpOnly / Secure / SameSite=Strict) + D1 永続化方式で実装し、
同一オリジン構成で CORS を不要にする (MUST)。

Rationale: 運用環境の制約を後付けで満たそうとすると Use Case 層に環境依存が
染み出し、原則 I に違反する。最初から Cloudflare の制約に合う選択肢のみを
許容することで、アーキテクチャと運用の整合を保つ。

## Technology & Operational Constraints

- 言語: TypeScript (Frontend / Backend ともに) (MUST)
- Frontend: React + Vite、デプロイ先は Cloudflare Pages (MUST)
- Backend: Hono、デプロイ先は Cloudflare Workers (MUST)
- DB: Cloudflare D1。マイグレーションは Wrangler 管理下に置く (MUST)
- パッケージ管理: Yarn workspaces によるモノレポ (MUST)
- テストランナー: Vitest (MUST)、Linter: ESLint (MUST)
- セッション: Cookie ベース、`HttpOnly` / `Secure` / `SameSite=Strict` /
  `Max-Age=1 year`、トークンは D1 に永続化 (MUST)
- API エラーレスポンスは `{ "error": { "code": "CODE", "message": "..." } }`
  形式に統一し、HTTP ステータスは 400 (入力)/ 401 (未認証) / 404 (不在) /
  500 (内部) を用いる (MUST)
- ディレクトリ: `backend/src/{domain,usecase,infrastructure,presentation}` を
  バックエンドの正規構造とする (MUST)。テストは各レイヤ直下 `__test__/` に
  配置する (MUST)
- 秘匿情報（API キー・セッションシークレット等）はリポジトリにコミット禁止
  (MUST NOT)。Cloudflare の Secrets / `.dev.vars` を使用する (MUST)

詳細な構想・データモデル・API・セッション仕様は `idea/` 配下を参照すること
（`idea/` は参照のみ、編集禁止）。

## Development Workflow & Quality Gates

1. すべての変更は feature branch 上で行い、`main` への直接 push は禁止
   (MUST NOT)。
2. PR には対応する仕様 (`specs/<###-feature>/spec.md`) と計画
   (`plan.md`) への参照を含めるか、Spec Kit のフロー外であることを明示する
   (MUST)。
3. PR マージ前のチェック:
   - ESLint が Pass (MUST)
   - Vitest が Pass、かつ新規 Domain / Use Case 機能に対応するテストが含まれて
     いる (MUST)
   - 変更が `idea/` の MVP スコープを越えないこと、または `spec.md` で
     明示的に拡張が承認されていること (MUST)
4. Lint / テストはサブエージェントで実行し、結果は CLAUDE.md 既定の
   `ERROR / WHY / FIX / EXAMPLE` 形式でメインに返却する (MUST)。
5. レビューでは本憲法の各原則 (I〜V) を Constitution Check として明示的に
   照合する (MUST)。違反がある場合は `Complexity Tracking` セクションに
   理由を記載し、より単純な代替案を却下した理由を併記する (MUST)。
6. ハーネス信号（ESLint / Vitest / CI ログ）を「黙らせる」変更
   （`eslint-disable` 常用、`it.skip`、テスト削除、CI ジョブの条件外し等）は
   それ単独では PR として承認しない (MUST NOT)。再発防止策が同 PR 内に含まれて
   いる場合のみ可。

## Governance

- 本憲法は他のすべての開発慣行・スタイルガイドに優先する (Supremacy)。
- 本憲法と矛盾する `CLAUDE.md` / `idea/` 記載が発覚した場合は、まず憲法の
  解釈を確認し、解釈で解消できない場合は本憲法の改訂手続きを経る。
- 改訂手続: PR にて改訂提案 → 改訂理由・影響範囲（テンプレート/ドキュメント/
  進行中の機能）を Sync Impact Report として憲法ファイル冒頭に追記 →
  Maintainer のレビューを経てマージ。
- バージョニング (Semantic):
  - MAJOR: 既存原則の削除・後方非互換な再定義
  - MINOR: 原則・セクションの追加、または規範の実質的拡張
  - PATCH: 文言調整・誤字修正・非本質的なリファクタ
- `RATIFICATION_DATE` は初版採択日であり以後固定。`LAST_AMENDED_DATE` は
  本ファイルが実質改訂された最新日。
- 進行中の Spec / Plan / Tasks は、改訂後 1 PR 以内に本憲法との整合を取り直す
  (MUST)。

**Version**: 1.0.0 | **Ratified**: 2026-05-12 | **Last Amended**: 2026-05-12
