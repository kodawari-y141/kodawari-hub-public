# HTTP Contract: GET /api/health

## 概要

バックエンド（Cloudflare Workers 上の Hono）が「起動して応答可能である」ことを示すための
単一エンドポイント。Frontend の初期画面とローカル疎通検証、および CI 後の手動スモークに使う。

## Endpoint

- Method: `GET`
- Path: `/api/health`
- Auth: 不要
- Origin: 本番は同一オリジン (`https://<pages-domain>/api/health`)、ローカルは Vite proxy 経由で
  `http://localhost:5173/api/health` から `http://127.0.0.1:8787/api/health` へ転送。

## Request

ヘッダ・クエリ・ボディともになし。

## Response (200 OK)

- Content-Type: `application/json; charset=utf-8`
- Body schema:

```json
{
  "status": "ok",
  "checkedAt": "2026-05-12T03:14:15.926Z"
}
```

| field      | type   | constraint | description |
|------------|--------|-----------|-------------|
| `status`   | string | リテラル `"ok"` | Use Case が正常に値を返した場合は常に `"ok"` |
| `checkedAt`| string | RFC 3339 / ISO 8601 UTC, ミリ秒精度 | サーバ側でレスポンス生成時に取得する現在時刻 |

## Error responses

本仕様では明示的なエラーパスを持たない。Use Case `getHealthStatus()` は副作用を持たない
純関数のため失敗しない。Workers ランタイム障害でリクエストが到達しない場合は、HTTP 5xx
（Cloudflare のフォールバック）または接続失敗としてクライアント側で観測される（仕様外）。

## Caching / Headers

- `Cache-Control: no-store` を返す（クライアント側のキャッシュにより古いヘルス情報が
  使われないようにする）。
- 他にカスタムヘッダは付与しない。

## Use Case mapping

- Use Case: `backend/src/usecase/health.ts` → `getHealthStatus(): { status: 'ok'; checkedAt: string }`
- Test: `backend/src/usecase/__test__/health.test.ts` で先に Red を作成。
  - Test 1: `getHealthStatus()` が `status: 'ok'` を返す。
  - Test 2: `checkedAt` が ISO 8601 形式である（`new Date(x).toISOString() === x`）。
- Presentation: `backend/src/presentation/health-route.ts` で Hono の `app.get('/api/health', ...)`
  として `getHealthStatus()` の戻り値を `c.json()` する。Presentation 層の単体テストは本仕様では
  作成しない（Clarification Q3）。
