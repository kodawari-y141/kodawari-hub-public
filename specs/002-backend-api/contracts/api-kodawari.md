# HTTP Contract: Kodawari API

「こだわり」の閲覧・自身の登録/取得/削除を担う 4 エンドポイント。

## 共通レスポンスヘッダ

- すべてのエンドポイントで `Cache-Control: no-store` を返す (FR-012)

## 共通エラー

- 認証必須エンドポイント (`GET /api/kodawari/me`, `PUT /api/kodawari/me`, `DELETE /api/kodawari/me`):
  Cookie 無 / 無効時に `401 UNAUTHORIZED` (FR-004)
- 想定外: `500 INTERNAL_ERROR`

---

## 1. `GET /api/kodawari` — 全こだわりをランダム順で取得 (認証不要)

### Request

- Method / Path: `GET /api/kodawari`
- Cookie: 任意 (送られても無視)
- Query: `limit` (省略可)
  - 数値、1 以上の整数
  - 未指定時は **既定 50** (research R8)
  - 50 を超える値は静かに 50 へクランプ (FR-011)
  - 1 未満や数値以外は `400 VALIDATION_ERROR`

### Response

#### 200 OK

```json
{
  "items": [
    {
      "id": "<uuid>",
      "nickname": "やまだ",
      "frontText": "コーヒーは深煎り",
      "backText": "豆は産地で選ぶ"
    }
  ]
}
```

- 配列順序はランダム。連続呼び出しで毎回異なる順になる傾向 (US3 acceptance #2)
- 該当 0 件のとき: `{ "items": [] }` を返す (FR-009 / US3 acceptance #3)
- 各要素には所有者の `nickname` のみ含み、`userId` / `sessionToken` / `createdAt` などは含まない (FR-010)

#### 400 Bad Request

- `limit` の型違反など
- Body: `{ "error": { "code": "VALIDATION_ERROR", "message": "..." } }`

### Use Case mapping

- Use Case: `backend/src/usecase/list-kodawari.ts` の `listKodawari(deps, input: { limit?: number })`
- リポジトリ: `KodawariRepository.listRandom(limitClamped)`
- SQL: `SELECT k.id, k.front_text, k.back_text, u.nickname FROM kodawari k JOIN users u ON u.id = k.user_id ORDER BY RANDOM() LIMIT ?`

---

## 2. `GET /api/kodawari/me` — 自分のこだわり取得 (認証必須)

### Request

- Method / Path: `GET /api/kodawari/me`
- Cookie: `session_token` (必須)

### Response

#### 200 OK (登録あり)

```json
{
  "kodawari": {
    "id": "<uuid>",
    "frontText": "コーヒーは深煎り",
    "backText": "豆は産地で選ぶ"
  }
}
```

#### 200 OK (未登録 — Clarifications Q3 の決定)

```json
{ "kodawari": null }
```

- 「未登録」はエラーではなく正常状態。`404` は返さない (FR-005)

#### 401 Unauthorized

- 共通エラーに従う

### Use Case mapping

- Use Case: `backend/src/usecase/get-my-kodawari.ts`
- リポジトリ: `KodawariRepository.findByUserId(userId)` (`null` の場合 → 200 + `{ "kodawari": null }`)

---

## 3. `PUT /api/kodawari/me` — 自分のこだわり upsert (認証必須)

### Request

- Method / Path: `PUT /api/kodawari/me`
- Cookie: `session_token` (必須)
- Body: `application/json; charset=utf-8`

```json
{ "frontText": "コーヒーは深煎り", "backText": "豆は産地で選ぶ" }
```

| field        | type   | constraint                                              |
|--------------|--------|---------------------------------------------------------|
| `frontText`  | string | 必須、`trim()` 後に空でない、grapheme 1〜100             |
| `backText`   | string | 必須、`trim()` 後に空でない、grapheme 1〜100             |

### Response

#### 200 OK (上書き更新)

```json
{
  "kodawari": {
    "id": "<uuid>",
    "frontText": "コーヒーは深煎り",
    "backText": "豆は産地で選ぶ"
  }
}
```

#### 201 Created (新規作成)

- 同上ボディ。HTTP ステータスのみ 201

#### 400 Bad Request

- バリデーションエラー時

#### 401 Unauthorized

- 共通エラー

### Use Case mapping

- Use Case: `backend/src/usecase/upsert-my-kodawari.ts` の `upsertMyKodawari(deps, input)`
- Domain 検証: `KodawariText.parse(frontText)`, `KodawariText.parse(backText)` をそれぞれ実施
- リポジトリ: `KodawariRepository.upsert({ userId, frontText, backText })` → `Kodawari` 1 件
- Presentation 側責務: 新規 / 更新の判別 (Use Case が `{ created: boolean }` を返す形)

---

## 4. `DELETE /api/kodawari/me` — 自分のこだわり削除 (認証必須)

### Request

- Method / Path: `DELETE /api/kodawari/me`
- Cookie: `session_token` (必須)
- Body: なし

### Response

#### 204 No Content (削除成功 / 対象なし、いずれも成功扱い)

- ボディなし (FR-008 冪等性)

#### 401 Unauthorized

- 共通エラー

### Use Case mapping

- Use Case: `backend/src/usecase/delete-my-kodawari.ts`
- リポジトリ: `KodawariRepository.deleteByUserId(userId)` → `{ deleted: boolean }` (戻り値は本仕様ではログ用途等にも使わず破棄)
