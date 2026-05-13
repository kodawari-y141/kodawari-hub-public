# Phase 1 Data Model: 003-frontend

**Date**: 2026-05-13
**Spec**: [spec.md](spec.md)
**Goal**: フロントエンドが扱うエンティティと、その遷移・関係を確定する。永続化は backend / D1 に委ね、frontend は表示・編集対象とアプリ状態のみを管理する。

---

## 1. 表示・編集対象エンティティ

### 1.1 User (`frontend/src/domain/user.ts`)

```ts
export interface User {
  id: string;        // UUID。表示用識別子
  nickname: string;  // 1〜20 grapheme
}
```

- 由来: `GET /api/users/me` または `POST /api/users` のレスポンス `{ user: { id, nickname } }`。
- `sessionToken` / `createdAt` はフロントに渡らない (contracts により backend が出力しない)。
- バリデーション: §3.1。

### 1.2 MyKodawari (`frontend/src/domain/kodawari.ts`)

```ts
export interface MyKodawari {
  id: string;            // UUID
  frontText: string;     // 1〜100 grapheme
  backText: string;      // 1〜100 grapheme
}
```

- 由来: `GET /api/kodawari/me` または `PUT /api/kodawari/me`。
- 未登録のときは `null` (型は `MyKodawari | null`)。

### 1.3 KodawariCard (`frontend/src/domain/kodawari.ts`)

```ts
export interface KodawariCard {
  id: string;
  nickname: string;
  frontText: string;
  backText: string;
}
```

- 由来: `GET /api/kodawari` の要素。
- 一覧表示の最小単位。`flipped: boolean` はカードコンポーネント内のローカル state。

---

## 2. アプリ状態 (UI State)

### 2.1 AuthState (`frontend/src/presentation/hooks/auth-context.tsx`)

```ts
export type AuthState =
  | { status: 'loading' }
  | { status: 'unauthenticated' }
  | { status: 'authenticated'; me: User };
```

- 遷移 (Clarifications Q1 反映):
  - `loading` → 起動時 `GET /api/users/me` の結果次第で `authenticated` or `unauthenticated`。
  - `unauthenticated` → ニックネーム登録 (`POST /api/users` 成功) → `refresh()` → `authenticated`。
  - `authenticated` → 401 を保護 API で受領 → `refresh()` → `unauthenticated`。
- 影響:
  - `/` (TopPage) のヒーロー領域は `status` に応じて `NicknameForm` / `WelcomeBox` を出し分ける (Clarifications Q1)。
  - `/me` (MePage) は `unauthenticated` を検知したら `/` に `replaceState` でリダイレクト。

### 2.2 PageState (画面ローカル)

#### MePageState

```ts
type MePageState =
  | { kind: 'loading' }
  | { kind: 'idle:empty' }                                 // 未登録 (kodawari: null)
  | { kind: 'idle:loaded'; kodawari: MyKodawari }          // 登録済み
  | { kind: 'submitting'; from: 'empty' | 'loaded' }
  | { kind: 'deleting' };
```

#### TopPageState

```ts
type TopPageState =
  | { kind: 'loading' }
  | { kind: 'loaded'; items: KodawariCard[] }
  | { kind: 'empty' }                                      // items.length === 0 (FR-012)
  | { kind: 'error'; retryable: true };
```

#### NicknameRegistrationState (TopPage hero のフォーム内)

```ts
type RegistrationState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'fieldError'; message: string };               // ローカル / API VALIDATION_ERROR
```

#### CardFlipState (各カード)

```ts
type CardFlipState = {
  flipped: boolean;
  animating: boolean;                                       // transitionend を受けるまで true
};
```

- `prefers-reduced-motion: reduce` 時は CSS `transition: none` で `animating` の意味がなくなる (Clarifications Q4)。React 側のロジックは変えない。

### 2.3 MessageBanner State (グローバル — AuthContext と同じ Provider)

```ts
type Banner =
  | null                                                    // 非表示
  | { kind: 'success'; message: string }                    // role="status"
  | { kind: 'error'; message: string };                     // role="alert"
```

- 表示位置: 各ページ上部に固定 (Clarifications Q3)。
- 自動消去なし。ユーザーが「閉じる」or 次の表示で上書き。

---

## 3. Domain Value Objects (バリデーション)

### 3.1 Nickname (`frontend/src/domain/nickname.ts`)

```ts
type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; code: 'VALIDATION_ERROR'; message: string };

export const Nickname: {
  parse(input: unknown): ParseResult<string>;
};
```

- 仕様: backend `Nickname.parse` と同一。
- テスト (Test-First): backend `nickname.test.ts` の境界 6 ケースを複製。

### 3.2 KodawariText (`frontend/src/domain/kodawari-text.ts`)

- `Nickname` と同形式で、grapheme 1〜100。`trim()` 空チェック含む。backend と完全互換。

### 3.3 graphemeLength (`frontend/src/domain/grapheme.ts`)

- `new Intl.Segmenter('ja', { granularity: 'grapheme' })` を module scope で 1 度生成。

---

## 4. Use Case 入出力契約

```ts
type Deps = { api: ApiClient };

async function registerUser(deps: Deps, input: { nickname: string }): Promise<Result<{ user: User }, ApiError>>;
async function getMe(deps: Deps): Promise<Result<{ user: User } | null, ApiError>>;
async function getMyKodawari(deps: Deps): Promise<Result<{ kodawari: MyKodawari | null }, ApiError>>;
async function upsertMyKodawari(deps: Deps, input: { frontText: string; backText: string }): Promise<Result<{ kodawari: MyKodawari; created: boolean }, ApiError>>;
async function deleteMyKodawari(deps: Deps): Promise<Result<{ deleted: true }, ApiError>>;
async function listKodawari(deps: Deps): Promise<Result<{ items: KodawariCard[] }, ApiError>>;
```

- `upsertMyKodawari.created` は HTTP status (201 / 200) で判定。
- 401 を受けたら ApiError として上位に伝播、Presentation 層で `AuthContext.refresh()` を呼ぶ。

---

## 5. Result / ApiError 型

```ts
// frontend/src/domain/result.ts
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

// frontend/src/domain/api-error.ts
export interface ApiError {
  status: number;                          // 0 はネットワーク失敗
  code: string;                            // 'VALIDATION_ERROR' | 'UNAUTHORIZED' | 'SESSION_ALREADY_EXISTS' | 'INTERNAL_ERROR' | 'NETWORK_ERROR'
  message: string;                         // 表示用 (5xx 時は presentation 側で固定文言に置換)
}
```

---

## 6. 関係図

```
AuthContext (Provider)
├── status: loading / unauthenticated / authenticated
├── me?: User
├── banner: Banner
└── refresh(), showBanner(), dismissBanner()

TopPage (path: '/')
├── Hero (status に応じて差し替え)
│   ├── status === 'unauthenticated' → NicknameForm → RegisterUserUseCase
│   └── status === 'authenticated'   → WelcomeBox (Link to /me)
└── KodawariColumns
    ├── ListKodawariUseCase → items: KodawariCard[]
    └── 0..n KodawariCard (each holds flipped/animating local)

MePage (path: '/me')
├── status !== 'authenticated' → /` に replaceState で誘導
└── status === 'authenticated'
    ├── GetMyKodawariUseCase → MyKodawari | null
    ├── UpsertMyKodawariUseCase
    └── DeleteMyKodawariUseCase
```

ユーザー 1 — 1 こだわり (backend で UNIQUE 制約)。

---

## 7. 永続化境界

- フロントは **何も永続化しない**。すべての状態は API ラウンドトリップで再構成可能。
- Cookie はブラウザが管理、`HttpOnly` のため JS から触らない。
