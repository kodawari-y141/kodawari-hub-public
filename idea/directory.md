# ディレクトリ構成

## 全体構成

```
kodawari-hub/
├── idea/                        # 要件構想ドキュメント
├── frontend/
│   ├── src/
│   │   ├── components/          # UIコンポーネント（Card, TopBar等）
│   │   ├── pages/               # ページコンポーネント（Top, MyKodawari）
│   │   ├── hooks/               # カスタムフック
│   │   ├── api/                 # バックエンドAPI呼び出し
│   │   └── types/               # 型定義
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── domain/              # エンティティ、ビジネスルール
│   │   ├── usecase/             # ユースケース（アプリケーション層）
│   │   ├── infrastructure/      # D1リポジトリ実装、セッション管理
│   │   ├── presentation/        # Honoルーター、リクエスト/レスポンス変換
│   │   └── index.ts             # エントリポイント
│   ├── wrangler.toml
│   └── package.json
├── package.json                 # ワークスペースルート（yarn workspaces）
├── eslint.config.js
└── CLAUDE.md
```

## テスト配置ルール

- テストファイルは各モジュール直下に `__test__/` ディレクトリを作成して配置
- 例: `backend/src/domain/__test__/kodawari.test.ts`
- 例: `frontend/src/components/__test__/Card.test.tsx`

## パッケージ管理

- Yarn workspaces によるモノレポ管理

## クリーンアーキテクチャ（backend）

| 層 | ディレクトリ | 責務 |
|---|---|---|
| Domain | `domain/` | エンティティ、ビジネスルール |
| Use Case | `usecase/` | アプリケーション固有のビジネスロジック |
| Infrastructure | `infrastructure/` | D1リポジトリ実装、セッション管理 |
| Presentation | `presentation/` | Honoルーター、リクエスト/レスポンス変換 |
