# Feature Specification: モノレポ環境構築と最低限の動作確認

**Feature Branch**: `001-scaffold-monorepo`
**Created**: 2026-05-12
**Status**: Draft
**Input**: User description: "環境構築を実施します。ideaディレクトリから構成に関する情報を取得し、最低限の動作確認までを完了させてください"

## Clarifications

### Session 2026-05-12

- Q: Node.js / Yarn のバージョン固定方針 → A: Node 20 LTS + Yarn 4 (Berry) を `package.json` の `packageManager` フィールドと `.nvmrc` の両方で固定する。
- Q: ローカル開発時の Frontend ↔ Backend 通信方式 → A: Vite dev server から `/api` を `wrangler dev` のローカルポートにリバースプロキシし、ローカルでも本番同様に「同一オリジン・CORS 不要」を再現する。
- Q: ヘルスチェック実装の Test-First 粒度 → A: Use Case 層に純関数 `getHealthStatus()` を置き、`backend/src/usecase/__test__/health.test.ts` で Red→Green。Presentation 層 (`/api/health` ルート) は Use Case を呼ぶ薄いラッパーとし、初期スキャフォールドではルート単体テストを書かない。
- Q: CI ワークフローのトリガと失敗時挙動 → A: `main` への push および任意ブランチからの PR をトリガに ESLint + Vitest を実行し、CI 緑を `main` の branch protection で required status check として必須化する。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - ローカルでフロントエンドとバックエンドが起動して相互通信できる (Priority: P1)

開発者が `git clone` 後、規定のコマンドだけでフロントエンド開発サーバとバックエンド開発サーバを
ローカルで起動し、ブラウザから開いた画面がバックエンドの "alive" 応答を表示できる。
これが達成できれば「Spec Kit / TDD を回す土台」が整ったと判断できる。

**Why this priority**: これが満たされない限り、後続の機能仕様（こだわり登録など）は
1 行も実装できない。本仕様の MVP の核。

**Independent Test**: 新しいクローン環境で `yarn install` →（フロント/バック起動コマンド）→
ブラウザでローカル URL を開き、画面に「バックエンドから取得した状態（"ok" 等）」が表示されることで検証可能。

**Acceptance Scenarios**:

1. **Given** リポジトリをクローンしルートで依存をインストールした状態,
   **When** フロントエンドの開発サーバとバックエンドの開発サーバを起動し、ブラウザで
   フロントエンドのローカル URL を開く,
   **Then** 画面にバックエンドから返された生存応答が描画され、エラーは表示されない.
2. **Given** バックエンドが起動している状態,
   **When** ヘルスチェック用エンドポイントに HTTP リクエストを送る,
   **Then** 200 応答と最小限の状態情報（例: `status: "ok"`）が返る.

---

### User Story 2 - Lint と単体テストがコマンド一発でグリーンになる (Priority: P1)

開発者が `yarn lint` と `yarn test` 相当のコマンドを実行すると、両 workspace に対して
ESLint と Vitest が走り、初期スキャフォールド時点ではすべてグリーンで終了する。
壊れた状態（意図的に Lint エラーやテスト失敗を仕込んだ状態）では非ゼロ終了する。

**Why this priority**: Constitution 原則 III（ハーネスエンジニアリング）の前提条件。
Red を Red と認識できないハーネスは無価値なため、MVP と同等の優先度。

**Independent Test**: 初期コミット直後に `yarn lint` と `yarn test` を実行して exit code 0 を
得る。次に dummy のシンタックス違反 / 失敗テストを一時的に追加して exit code が非 0 となることを
確認したのち revert する。

**Acceptance Scenarios**:

1. **Given** スキャフォールド完了直後の状態,
   **When** ルートで Lint 実行コマンドを叩く,
   **Then** すべての workspace の対象ファイルが Lint され、警告レベル含めて 0 件で終了する.
2. **Given** スキャフォールド完了直後の状態,
   **When** ルートでテスト実行コマンドを叩く,
   **Then** すべての workspace に最低 1 件のテストが存在し、全件成功する.
3. **Given** いずれかのファイルに故意に Lint 違反 / 失敗テストを混入した状態,
   **When** Lint またはテストを実行する,
   **Then** コマンドが非ゼロで終了し、違反内容がコンソールに表示される.

---

### User Story 3 - CI が push / PR に対して Lint・テストを実行する (Priority: P2)

GitHub への push と PR 作成をトリガに、CI で ESLint と Vitest が自動実行される。
失敗時はマージブロック相当の表示になる。

**Why this priority**: Constitution 原則 III の運用面。ローカルだけでも MVP は成立するが、
レビュー時の保証として早期に必要。MVP の翌イテレーションで導入する想定。

**Independent Test**: feature ブランチを push し、GitHub Actions の Workflow run が
緑になることを確認。次に dummy 失敗をコミットして同 Workflow が赤になることを確認。

**Acceptance Scenarios**:

1. **Given** リポジトリの GitHub 上のリモートに対する push 権限がある状態,
   **When** 任意のブランチに push する,
   **Then** CI ワークフローが起動し、ESLint と Vitest を実行して結果を Checks に表示する.
2. **Given** CI が緑になっている PR の状態,
   **When** Lint またはテストを壊すコミットを追加する,
   **Then** Checks が失敗となり PR の状態に反映される.

---

### Edge Cases

- ローカル開発機に Node 20 LTS / Yarn 4 が入っていない場合: `.nvmrc` および `packageManager` フィールドの
  指定が満たされないとセットアップ手順自体が失敗する。この場合エラーは「期待バージョン」と
  「検出バージョン」が分かる形で出力されなければならない。
- Cloudflare アカウント未連携の状態でローカル開発を行う場合: ローカル開発（`wrangler dev` 相当）は
  ログイン不要で動作すること（実デプロイは本仕様のスコープ外）。
- D1 などの永続化基盤を本仕様で必須としない: 「最低限の動作確認」は永続化を伴わない疎通までで足り、
  スキーマ作成・マイグレーション運用は別仕様で扱う。
- Windows / macOS / Linux いずれの開発機でも同じ手順で起動できること（PowerShell / Bash の差異に
  起因する手順分岐は許容するが、実行結果は同じ）。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: リポジトリは単一のモノレポとして、フロントエンドとバックエンドを別 workspace として
  共存させ、ルート 1 回の依存インストールで両 workspace の依存が解決されなければならない。
- **FR-002**: フロントエンド workspace は、ローカル開発用コマンド一つで開発サーバが起動し、
  ブラウザから最初の画面が表示されなければならない。
- **FR-003**: バックエンド workspace は、ローカル開発用コマンド一つで開発サーバが起動し、
  ヘルスチェック相当のエンドポイント（`/api/health` 等の単一エンドポイント）に対する HTTP リクエストで
  200 と最小限の状態情報を返さなければならない。
- **FR-004**: フロントエンドの初期画面は、起動中のバックエンドのヘルスチェック応答を取得して
  画面に表示しなければならない（フロント↔バック疎通の証明）。ローカル開発時は Vite dev server の
  プロキシ設定により `/api/*` を `wrangler dev` のローカルポートへ転送し、フロントエンドのコードは
  本番と同じ相対パス `/api/...` でリクエストを発行する（CORS 設定を持ち込まないこと）。
- **FR-005**: Lint コマンドはルートから 1 回で全 workspace に対して実行され、初期状態で 0 件成功する
  ことを終了コード 0 で示さなければならない。
- **FR-006**: テストコマンドはルートから 1 回で全 workspace に対して実行され、各 workspace に
  最低 1 件のテストが存在し、初期状態で全件成功することを終了コード 0 で示さなければならない。
- **FR-007**: バックエンドのソースは Constitution 原則 I（クリーンアーキテクチャ）に従い、
  `domain` / `usecase` / `infrastructure` / `presentation` の 4 ディレクトリと、各ディレクトリ直下に
  `__test__/` を持つ初期構造で作成されなければならない。スキャフォールド時点では各ディレクトリは
  実装が無い空ファイル / プレースホルダで構わないが、構造は存在しなければならない。
- **FR-008**: ヘルスチェック相当のロジックは Use Case 層の純関数（例: `getHealthStatus()`）として
  実装し、`backend/src/usecase/__test__/health.test.ts` の Vitest テストを先に Red の状態で書いた
  のちに実装で Green とする（Constitution 原則 II / Test-First）。コミット履歴または PR 上で
  Red→Green が確認可能であること。Presentation 層（Hono の `/api/health` ルート）は Use Case を
  呼び出すだけの薄いラッパーとし、初期スキャフォールドではルート単体テストを必須としない。
- **FR-009**: GitHub Actions による CI ワークフローを定義し、`main` ブランチへの push および任意ブランチ
  からの PR をトリガに ESLint と Vitest を実行しなければならない。`main` ブランチには branch protection
  を設定し、当該 CI 緑を required status check としてマージ可否に連結する（User Story 3）。
- **FR-010**: README には、クローン直後から「フロントエンド画面にバックエンド応答が表示される」
  までの手順、および Lint・テスト・CI に関する一行説明を含めなければならない。
- **FR-011**: ESLint と Vitest の設定はリポジトリにコミットされ、両 workspace に適用されなければ
  ならない（重複は許容するが、設定が無い workspace があってはならない）。
- **FR-012**: 永続化（D1 等）の初期化・マイグレーションは本仕様では必須としない。スキャフォールド側で
  プレースホルダ（コメント等）を残してもよいが、ヘルスチェック疎通の成立に DB 接続を要求してはならない。

### Key Entities

該当なし（環境構築仕様であり、永続化エンティティは扱わない）。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 新規にリポジトリをクローンした開発者が、README 記載の手順のみで
  「フロントエンド画面にバックエンド応答が表示される」状態に 10 分以内に到達できる。
- **SC-002**: ルートからの Lint コマンドが、初期スキャフォールド状態で 100% 成功する（exit code 0）。
- **SC-003**: ルートからのテストコマンドが、初期スキャフォールド状態で 100% 成功する（exit code 0）。
- **SC-004**: 故意の Lint 違反または失敗テストを混入したコミットを push したとき、
  CI ワークフローが赤くなる確率が 100%（誤検知率 0%）。
- **SC-005**: バックエンドのヘルスチェック応答は、ローカル環境において 1 秒以内にクライアントへ到達する。

## Assumptions

- ローカル開発機には Node.js 20 LTS、Yarn 4 (Berry)、Git が導入済みである。バージョンは
  ルート `package.json` の `packageManager` フィールドと `.nvmrc` の双方で固定し、`corepack enable` で
  Yarn のバージョンが自動解決されることを前提とする。
- Cloudflare アカウントへの本番デプロイは本仕様の範囲外であり、`wrangler dev` 相当のローカル実行は
  ログイン不要で動作する設定とする。
- 永続化スキーマ（User / Kodawari テーブル等）の作成・マイグレーションは後続の機能仕様で扱い、
  本仕様の「最低限の動作確認」には含めない。
- フロントエンドとバックエンドの本番統合（Cloudflare Pages + Workers 側での同一オリジン配信、`/api`
  ルーティング等）の最終的な仕上げは後続仕様で扱い、本仕様では「ローカルで Vite proxy 経由で疎通
  できる」までを到達点とする。
- 「ヘルスチェック」エンドポイントの正確な URL とレスポンス JSON 形式は実装計画 (`/speckit.plan`) で
  詳細化する。本仕様では「単一の GET エンドポイントが 200 と最小限の状態情報を返す」までを規定する。
- README はリポジトリ直下に 1 ファイル設置することで充足する。多言語化は本仕様の範囲外。
