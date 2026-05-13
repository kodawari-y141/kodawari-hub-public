# セッション設計

## 方式

Cookie ベースのセッション管理。セッショントークンを D1 に永続化する。

## トークン

- 生成: `crypto.randomUUID()`（Workers Runtime）
- 保存先: User テーブルの sessionToken カラム

## Cookie

| 属性 | 値 |
|---|---|
| 名前 | `session_token` |
| HttpOnly | true |
| Secure | true |
| SameSite | Strict |
| Path | / |
| Max-Age | 31536000（1年） |

## オリジン構成

フロントエンド（Pages）とバックエンド（Workers）を同一オリジンで配信する。
`/api` 以下のリクエストを Workers にルーティングし、CORS 設定を不要にする。

これにより Cookie の送受信がシンプルになり、SameSite=Strict でもセッションが機能する。

## フロー

1. 初回アクセス: フロントがニックネーム入力画面を表示
2. ニックネーム送信: `POST /api/users` → トークン生成 → D1 に User 作成 → Set-Cookie でトークン返却
3. 以降のリクエスト: Cookie のトークンで D1 から User を特定
