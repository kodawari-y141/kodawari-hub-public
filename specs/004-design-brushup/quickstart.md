# Quickstart: フロントエンドデザインブラッシュアップ

**Branch**: `004-design-brushup` | **Date**: 2026-05-13

本フィーチャーの動作確認手順（ローカル開発、視覚確認、テスト実行）。実装フェーズで `/speckit.implement` を回す際の最終チェックリストとしても使う。

---

## 1. 前提

- Yarn 4.x（モノレポルート `package.json` で `packageManager` 指定済）
- Node.js 20 LTS
- Wrangler CLI（`backend/` ローカル起動用）
- `idea/design-brushup/` のモック (`design-mock/index.html`) はブラウザで直接開いて視覚的参照に使う

---

## 2. ローカル起動

### Backend（Hono on Wrangler）

```bash
yarn workspace @kodawari-hub/backend dev
# → http://127.0.0.1:8787
```

### Frontend（Vite Dev Server）

```bash
yarn workspace @kodawari-hub/frontend dev
# → http://127.0.0.1:5173
```

Vite は backend 8787 へ `/api/*` をプロキシする想定（既存 `vite.config.ts` 参照）。

### シード投入（任意、UI 確認用に総件数を稼ぐ）

```bash
yarn workspace @kodawari-hub/backend seed
# 既存スクリプトで 50 件投入。grid + "もっと見る" の挙動確認に十分。
```

---

## 3. 視覚確認チェックリスト

### 3.1 トップページ（未ログイン）

- [ ] ファーストビュー (1280×800) に以下が同時に見える:
  - ブランドワードマーク `Kodawari · Hub`
  - 大型スローガン（モック準拠：「こだわり」「カチ」がブランド色で強調）
  - フロストガラス調のニックネーム入力フォーム + 「はじめる」ボタン
  - 少なくとも 2 種類以上の装飾モチーフ
- [ ] 背景色は `#f1e8d8` 系のクリーム
- [ ] スローガン特定キーワードに薄い下線アクセントが入っている

### 3.2 トップページ（カード一覧）

- [ ] カード一覧は静的グリッド（mobile 1 / tablet 2 / desktop 3 列）で並ぶ
- [ ] 2 列以上のとき装飾的な縦オフセット（偶数列が少し下がる等）が効いている
- [ ] 初期表示で 12 枚（既定値）程度のカードが表示される
- [ ] 一覧末尾に「もっと見る」ボタンが見える（総件数が初期件数より多い場合）
- [ ] 「もっと見る」押下で次ページが追記され、ボタンがローディング状態に変わる
- [ ] 全件取得後は「もっと見る」が消える、または終端表示に切り替わる
- [ ] カードはクリームの表面 / 黒系の裏面（atelier 意匠）

### 3.3 カードフリップ

- [ ] カード（`button[aria-pressed]`）をクリックで裏返り、表→裏に切替
- [ ] 裏面に詳細テキスト + 著者ニックネームが表示される
- [ ] Enter / Space でも裏返る
- [ ] OS のモーション軽減（macOS: アクセシビリティ > モーションを減らす）を ON にしてリロードすると、フリップが瞬時切替になる

### 3.4 自分のこだわりページ `/me`（要ログイン）

- [ ] 登録 / 編集 / 削除フォームがフロストガラス調コンテナ内に収まる
- [ ] トップページと同じカラー・タイポ・装飾モチーフが適用されている
- [ ] 機能挙動（登録 / 更新 / 削除 + 確認ダイアログ + 成功メッセージ）は既存どおり動く

### 3.5 トップバー

- [ ] 新ワードマーク表記でログイン状態に応じたリンク・ユーザー名が表示
- [ ] 任意のページからリンクで遷移が成立

### 3.6 レスポンシブ（360 / 768 / 1280 / 1440 px）

- [ ] テキスト折返し崩れ、要素はみ出し、フォーム入力不能などの破綻なし
- [ ] スローガンとフォームは狭幅で縦並びに切替

### 3.7 アクセシビリティ

- [ ] DevTools の Lighthouse Accessibility で WCAG AA 違反 0 件
- [ ] 装飾モチーフは `aria-hidden="true"` 等で支援技術から無視される
- [ ] フォントが Noto Sans JP（または `font-display: swap` のフォールバックから差し替わる）

---

## 4. テスト実行

### Lint

```bash
yarn lint
```

### Unit / Component Test (Vitest)

```bash
yarn workspace @kodawari-hub/backend test
yarn workspace @kodawari-hub/frontend test
```

期待: `listKodawari` の offset / total / VALIDATION_ERROR ケース、`KodawariGrid` / `LoadMoreButton` / `HeroSection` / `GlassPanel` の各テストがグリーン。

### E2E (Playwright)

```bash
yarn workspace @kodawari-hub/frontend e2e
```

期待: `browse.spec.ts` の更新版（ページネーション挙動、フリップ、reduced-motion、レスポンシブ）がすべてグリーン。

---

## 5. プレビュービルドでパフォーマンス確認

```bash
yarn workspace @kodawari-hub/frontend build
yarn workspace @kodawari-hub/frontend preview
# → http://127.0.0.1:4173 で Lighthouse 実行
```

期待:
- LCP < 2.5s
- フォントが `font-display: swap` で初期表示をブロックしない
- バンドルサイズの font 部分が極端に大きくない（暫定上限 500KB 程度を目安）

---

## 6. 完了判定

以下が全て満たされたら本フィーチャー完了:

- [ ] `yarn lint` グリーン（warnings = 0）
- [ ] Backend / Frontend の Vitest がすべてグリーン
- [ ] Playwright E2E がすべてグリーン
- [ ] 上記 3.x の視覚確認チェックリストがすべてチェック済
- [ ] spec.md の SC-001〜SC-006 がいずれも検証可能
- [ ] `_redirects` / Wrangler 設定への副作用なし（フロント単体の改修で完結）
- [ ] PR 説明に Constitution Check の項目（I〜V）に対する遵守状況を明記
