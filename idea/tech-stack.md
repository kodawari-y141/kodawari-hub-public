# 技術スタック

## 確定済み

| レイヤー | 技術 | デプロイ先 |
|---|---|---|
| フロントエンド | React + Vite | Cloudflare Pages |
| バックエンド | Hono | Cloudflare Workers |
| データベース | Cloudflare D1 (SQLite) | - |
| セッション | Cookie + D1 永続化 | - |
| テスト | Vitest | - |
| リンター | ESLint（Prettier不使用） | - |
| CSS | Tailwind CSS | - |

## 構成方針

- Yarn workspaces によるモノレポ（frontend / backend を1リポジトリ）
- フロント/バックエンドの物理的分離によるクリーンアーキテクチャ
- Cloudflareネイティブな構成を優先
- テストは各モジュール直下の `__test__/` に配置
