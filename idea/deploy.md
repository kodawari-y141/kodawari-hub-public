# デプロイプロセス

## 方式

GitHub Actions による自動デプロイ

## パイプライン

```
push / PR → lint (ESLint) → test (Vitest) → deploy
```

- **frontend**: Cloudflare Pages へデプロイ
- **backend**: Cloudflare Workers へデプロイ（wrangler deploy）

## ブランチ戦略

- Spec Kit のワークフローに従い、要件ごとにブランチを作成
- main へのマージでデプロイ実行

## 環境

- 本番のみ（ステージング環境なし、研修用途のため）
