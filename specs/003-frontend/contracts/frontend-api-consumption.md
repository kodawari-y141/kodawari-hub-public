# Frontend → Backend API Consumption Contract

**Date**: 2026-05-13
**Scope**: 003-frontend が `specs/002-backend-api/` の API をどう消費するかを、フロント側責務として固定する。Backend 側の挙動は contract で定義済み。本ドキュメントは frontend 側の **呼び出し方** と **状態遷移** を確定する。

## 共通

- ベース URL: 同一オリジン。パス相対 (`/api/...`) で発行。
- 共通設定:
  - `credentials: 'include'`、`cache: 'no-store'` (FR-026)
  - リクエスト body 有: `Content-Type: application/json; charset=utf-8`
- 認証: Cookie `session_token` (HttpOnly)。JS からは触らない。
- レスポンス: `Result<T, ApiError>` 形式に正規化して Use Case に渡す。
- フィードバック表示: 4xx は `error.message` を **MessageBanner** にそのまま表示、5xx は固定文言にフォールバック (Spec FR-015 / Clarifications Q3)。

---

## 1. POST /api/users (ニックネーム登録)

| 項目 | 仕様 |
|---|---|
| 呼び出し元 | `RegisterUserUseCase` (TopPage Hero の NicknameForm) |
| Body | `{ "nickname": string }` (frontend で `Nickname.parse` を pass したもの) |
| 期待ステータス | 201 / 400 / 409 / 500 |
| 成功時 | `AuthContext.refresh()` を呼んで `authenticated` 状態へ。MessageBanner に `success`「ようこそ <nickname> さん」表示 |
| 400 時 | フォームに `error.message` 表示、入力値保持。Banner には出さない (フィールド側) |
| 409 時 | MessageBanner に「すでにセッションを保持しています。ページを再読み込みします」+ `refresh()` 実行 |
| 5xx 時 | Banner に「時間を置いて再度お試しください」、入力値保持 |

### Frontend バリデーション (送信前)

- `Nickname.parse(input.nickname)` → `ok: false` ならフィールドエラー (Banner には出さない)。API は呼ばない。

---

## 2. GET /api/users/me (自分情報取得)

| 項目 | 仕様 |
|---|---|
| 呼び出し元 | `GetMeUseCase` (AuthProvider 初回マウント + `refresh()`) |
| 期待ステータス | 200 / 401 / 500 |
| 200 時 | `AuthState` を `{ status: 'authenticated', me }` |
| 401 時 | `AuthState` を `{ status: 'unauthenticated' }`。Banner は出さない (正常な未認証フロー) |
| 5xx 時 | `AuthState` を `unauthenticated` + Banner に「接続に失敗しました」 |

### 呼び出しタイミング

1. AuthProvider の初回マウント
2. `POST /api/users` 成功直後
3. 保護 API 呼出しで 401 を受領した直後

---

## 3. GET /api/kodawari (公開ランダム一覧)

| 項目 | 仕様 |
|---|---|
| 呼び出し元 | `ListKodawariUseCase` (TopPage マウント / 「再読込」ボタン) |
| Query | 指定しない (backend デフォルト 50) |
| 期待ステータス | 200 / 500 |
| 200 時 | `items: KodawariCard[]` を state へ。空配列なら `EmptyState` を描画 (FR-012) |
| 5xx 時 | `MessageBanner` error + 再読込ボタン (TopPageState は `error`) |

---

## 4. GET /api/kodawari/me (自分のこだわり取得)

| 項目 | 仕様 |
|---|---|
| 呼び出し元 | `GetMyKodawariUseCase` (MePage マウント) |
| 期待ステータス | 200 / 401 / 500 |
| 200 + kodawari: null | `idle:empty` |
| 200 + kodawari 値あり | `idle:loaded` |
| 401 時 | `AuthContext.refresh()` → `unauthenticated` → `/` リダイレクト (FR-003 / Clarifications Q1) |
| 5xx 時 | MessageBanner error + 再試行可 |

---

## 5. PUT /api/kodawari/me (こだわり upsert)

| 項目 | 仕様 |
|---|---|
| 呼び出し元 | `UpsertMyKodawariUseCase` (MePage の保存ボタン) |
| Body | `{ "frontText": string, "backText": string }` (frontend で `KodawariText.parse` 双方 Pass 後) |
| 期待ステータス | 201 / 200 / 400 / 401 / 500 |
| 成功時 | MePage state を `idle:loaded` に。Banner success: `created` なら「登録しました」、否なら「更新しました」 |
| 400 時 | フィールド近傍にエラー、フォーム保持。Banner には出さない |
| 401 時 | refresh → unauthenticated → `/` 誘導 |
| 5xx 時 | Banner error + 再試行可、フォーム保持 |

### Frontend バリデーション (送信前)

- `KodawariText.parse(frontText)` と `KodawariText.parse(backText)` を双方 Pass しないと送信しない。

---

## 6. DELETE /api/kodawari/me (こだわり削除)

| 項目 | 仕様 |
|---|---|
| 呼び出し元 | `DeleteMyKodawariUseCase` (削除ボタン → `confirm()` ダイアログ後) |
| 期待ステータス | 204 / 401 / 500 |
| 204 時 | MePage state を `idle:empty` に。Banner success: 「削除しました」 |
| 401 時 | refresh → unauthenticated → `/` 誘導 |
| 5xx 時 | Banner error + 再試行可、登録済み状態維持 |

確認ダイアログはブラウザ標準 `confirm()` を使用 (Constitution IV)。

---

## 共通エラー正規化 (`api-client.ts`)

```ts
type RawError = { error?: { code?: string; message?: string } };

function normalize(res: Response, body: unknown): ApiError {
  const raw = (body ?? {}) as RawError;
  return {
    status: res.status,
    code: raw.error?.code ?? (res.status >= 500 ? 'INTERNAL_ERROR' : 'UNKNOWN'),
    message: raw.error?.message ?? '不明なエラーが発生しました',
  };
}
```

- ネットワーク失敗 (`fetch` reject): `{ status: 0, code: 'NETWORK_ERROR', message: '通信に失敗しました。回線を確認して再度お試しください' }`。

---

## エンドポイント呼出マトリクス

| 画面 / トリガ | 呼ぶ API | 認証必要 | 結果による画面遷移 |
|---|---|---|---|
| アプリ起動 | GET /api/users/me | × (401 想定込み) | AuthState 確定 |
| TopPage 初回 | GET /api/kodawari | × | カード描画 / 空状態 / エラー |
| TopPage Hero (未認証) 送信 | POST /api/users | × | refresh → authenticated。Banner success |
| TopPage 「自分のこだわり」リンク | (なし) | × (auth は presentation 側でガード) | クライアントルーティング `/me` |
| MePage マウント (auth後) | GET /api/kodawari/me | ○ | idle:empty / idle:loaded |
| 保存ボタン | PUT /api/kodawari/me | ○ | idle:loaded + Banner success |
| 削除ボタン | DELETE /api/kodawari/me | ○ | idle:empty + Banner success |
| 401 を保護 API で受領 | (内部) | — | refresh → unauthenticated → `/` |
