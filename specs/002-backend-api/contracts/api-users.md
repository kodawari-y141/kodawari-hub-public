# HTTP Contract: Users API

セッション主体 (`User`) を生成・参照する 2 エンドポイント。

## 1. `POST /api/users` — ニックネーム登録 + セッション発行

### Request

- Method / Path: `POST /api/users`
- Origin: 同一オリジン (本番 / ローカル) のみ。CORS ヘッダ非出力
- Cookie: `session_token` が **無い、または対応する利用者が存在しない** 状態でのみ受理
- Body: `application/json; charset=utf-8`

```json
{ "nickname": "やまだ" }
```

| field      | type   | constraint                                                 |
|------------|--------|------------------------------------------------------------|
| `nickname` | string | 必須、`trim()` 後に空でない、拡張グラフェムクラスタで 1〜20 |

### Response

#### 201 Created (新規作成成功)

- Body:

```json
{ "user": { "id": "<uuid>", "nickname": "やまだ" } }
```

- Headers:
  - `Set-Cookie: session_token=<uuid>; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=31536000`
  - `Cache-Control: no-store`

#### 400 Bad Request (バリデーションエラー)

- `nickname` が欠落・型違反・空・空白のみ・20 grapheme 超のとき
- Body は FR-013 統一フォーマット:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "nickname は 1〜20 文字で指定してください" } }
```

#### 409 Conflict (既存セッション保有時の再登録)

- 受信した `session_token` Cookie が **存在し、かつ対応する利用者がデータベース上に存在する** とき
- Body:

```json
{ "error": { "code": "SESSION_ALREADY_EXISTS", "message": "既にセッションを保有しています。先にクライアントで Cookie を削除してください" } }
```

#### 500 Internal Server Error

- DB 失敗等の想定外エラー時
- Body: `{ "error": { "code": "INTERNAL_ERROR", "message": "..." } }`

### Use Case mapping

- Use Case: `backend/src/usecase/register-user.ts` の `registerUser(deps, input)`
- Domain 検証: `Nickname.parse(input.nickname)` → 失敗時は `VALIDATION_ERROR` を返却
- リポジトリ: `UserRepository.create({ nickname })` → `{ id, sessionToken, createdAt }`
- Presentation 側責務: Cookie の付与 (Use Case は文字列のみ返す)

---

## 2. `GET /api/users/me` — 自分のユーザー情報取得

### Request

- Method / Path: `GET /api/users/me`
- Origin: 同一オリジンのみ
- Cookie: `session_token` (必須)
- Body: なし

### Response

#### 200 OK

```json
{ "user": { "id": "<uuid>", "nickname": "やまだ" } }
```

- Headers: `Cache-Control: no-store`

#### 401 Unauthorized (未認証)

- Cookie が無い、または `session_token` に対応する利用者が DB に無いとき
- Body:

```json
{ "error": { "code": "UNAUTHORIZED", "message": "セッションが有効ではありません" } }
```

- Headers (任意・推奨): 無効化用 `Set-Cookie: session_token=; Path=/; Max-Age=0` で
  クライアント側 Cookie を片付ける (spec の Edge Case「削除済みユーザーの Cookie」を満たす)

#### 500 Internal Server Error

- 上記同様

### Use Case mapping

- Use Case: `backend/src/usecase/get-me.ts` の `getMe(deps, input: { sessionToken: string | undefined })`
- リポジトリ: `UserRepository.findBySessionToken(token)`
- Presentation 側責務: Cookie の取り出し、401 時の Cookie 無効化ヘッダ付与
