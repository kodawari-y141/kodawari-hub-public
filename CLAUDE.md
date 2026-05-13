ユーザーの「こだわり」を登録・閲覧できるWebアプリケーション。

## 基本ルール
* ユーザーとの応答、文章作成、コードコメントは原則日本語
* Linter, テストは原則サブエージェントで実施しサブエージェントから以下の結果を受け取ること
    * ERROR: [何が間違っているか]
        [どのファイル:行番号]
        WHY: [なぜこのルールがあるか、資料へのリンク]
        FIX: [具体的な修正手順、コード例があれば含む]
        EXAMPLE:
            // Bad:
            // Good:

## Skills
* `idea-context` — 実装・設計・テスト・レビュー等プロジェクト固有の前提知識が必要な作業に着手する前に自動起動。`idea/` 配下の構想資料を参照する。
    * このスキルが起動したら、メインで `idea/` を読み込まず、必ず `idea-context` サブエージェントを Agent ツールで呼び出して要点だけ取得すること。

## Agents (.claude/agents/)
* `idea-context` — `idea/` 専属リーダー。クエリに関連する記載を要約して出典付きで返す。実装着手前の前提確認に使用。

## Documents
* `idea/` — 検討時の資料（参照のみ、編集禁止）。インデックスは `idea/CLAUDE.md`。

<!-- SPECKIT START -->
## Active Spec Kit Plan
* Feature: 004-design-brushup（フロントエンドデザインブラッシュアップ）
* Plan: [specs/004-design-brushup/plan.md](specs/004-design-brushup/plan.md)
* Spec: [specs/004-design-brushup/spec.md](specs/004-design-brushup/spec.md)
<!-- SPECKIT END -->